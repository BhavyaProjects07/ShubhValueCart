import prisma from "@/lib/prisma";
import { fetchAllZohoItems } from "./items";

let isSyncInProgress = false;
let syncLockTimestamp = 0;
const LOCK_TIMEOUT_MS = 45 * 1000; // 45 seconds auto-expiration

let currentSyncStatus = {
  isRunning: false,
  step: "IDLE",
  progress: 0,
  message: "No sync currently active",
  startedAt: null,
  itemsProcessed: 0,
  itemsUpdated: 0,
  durationMs: 0,
};

function updateSyncStatus(updates) {
  currentSyncStatus = { ...currentSyncStatus, ...updates };
}

export function isZohoSyncInProgress() {
  if (isSyncInProgress && Date.now() - syncLockTimestamp > LOCK_TIMEOUT_MS) {
    // Auto-expire stale lock
    isSyncInProgress = false;
    syncLockTimestamp = 0;
    currentSyncStatus.isRunning = false;
    currentSyncStatus.step = "IDLE";
    currentSyncStatus.message = "Previous sync timed out";
  }
  return isSyncInProgress;
}

export function getSyncStatus() {
  if (isSyncInProgress && Date.now() - syncLockTimestamp > LOCK_TIMEOUT_MS) {
    isSyncInProgress = false;
    syncLockTimestamp = 0;
    currentSyncStatus.isRunning = false;
    currentSyncStatus.step = "IDLE";
    currentSyncStatus.message = "Previous sync timed out";
  }
  return {
    ...currentSyncStatus,
    isRunning: isSyncInProgress,
    elapsedMs: currentSyncStatus.startedAt ? Date.now() - currentSyncStatus.startedAt : 0,
  };
}

export function resetSyncLock() {
  isSyncInProgress = false;
  syncLockTimestamp = 0;
  currentSyncStatus = {
    isRunning: false,
    step: "IDLE",
    progress: 0,
    message: "Lock reset by user",
    startedAt: null,
    itemsProcessed: 0,
    itemsUpdated: 0,
    durationMs: 0,
  };
}

function normalizeCode(val) {
  return String(val || "")
    .trim()
    .replace(/\.0+$/, "")
    .trim()
    .toLowerCase();
}

function normalizeName(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s]/gi, "");
}

/**
 * Ultra-fast reconciliation engine between Zoho Inventory and Shubh Value Cart.
 * Fetches Zoho catalog (28 pages) and NeonDB products in parallel,
 * performs multi-factor O(1) matching, and bulk-updates changed stock.
 *
 * @param {Object} options
 * @param {string} [options.triggeredBy="SYSTEM"]
 * @param {Function} [options.onProgress]
 */
export async function syncZohoInventory({ triggeredBy = "SYSTEM", onProgress } = {}) {
  const now = Date.now();

  // Auto-expire lock if past timeout
  if (isSyncInProgress && now - syncLockTimestamp < LOCK_TIMEOUT_MS) {
    throw new Error(
      "A synchronization job is currently in progress. Please wait a few seconds and try again."
    );
  }

  isSyncInProgress = true;
  syncLockTimestamp = now;
  const startTime = Date.now();

  let itemsProcessed = 0;
  let itemsUpdated = 0;
  let itemsFailed = 0;
  const syncDetails = {
    matchedProducts: [],
    unmatchedZohoItems: [],
    unmatchedLocalProducts: [],
  };

  updateSyncStatus({
    isRunning: true,
    step: "STARTING",
    progress: 5,
    message: "Connecting to Zoho Inventory & database...",
    startedAt: startTime,
    itemsProcessed: 0,
    itemsUpdated: 0,
    durationMs: 0,
  });

  try {
    // 1. Fetch Zoho catalog (in parallel bursts) AND local NeonDB products SIMULTANEOUSLY
    if (onProgress) onProgress({ step: "FETCHING", message: "Fetching catalog from Zoho & local database..." });

    const [zohoItems, dbProducts] = await Promise.all([
      fetchAllZohoItems((p) => {
        const pct = Math.min(65, 10 + Math.round((p.fetchedSoFar / 5600) * 55));
        updateSyncStatus({
          step: "FETCHING_ZOHO",
          progress: pct,
          message: `Fetched ${p.fetchedSoFar.toLocaleString()} items from Zoho Inventory...`,
        });
        if (onProgress) {
          onProgress({
            step: "FETCHING_ZOHO",
            message: `Retrieved ${p.fetchedSoFar} items from Zoho...`,
          });
        }
      }),
      prisma.product.findMany({
        select: {
          id: true,
          itemCode: true,
          name: true,
          stock: true,
          inStock: true,
          zohoItemId: true,
          zohoSyncStatus: true,
        },
      }),
    ]);

    itemsProcessed = zohoItems.length;

    updateSyncStatus({
      step: "MATCHING",
      progress: 75,
      message: `Analyzing & matching ${zohoItems.length.toLocaleString()} Zoho items with local products...`,
    });

    // 2. Build fast lookup maps for Zoho items (O(1) lookups)
    const zohoById = new Map();
    const zohoBySku = new Map();
    const zohoByName = new Map();

    for (const z of zohoItems) {
      zohoById.set(String(z.itemId), z);
      if (z.sku) {
        zohoBySku.set(normalizeCode(z.sku), z);
      }
      if (z.name) {
        zohoByName.set(normalizeName(z.name), z);
      }
    }

    // 3. Multi-factor matching (ID -> SKU -> Normalized Name)
    if (onProgress) onProgress({ step: "ANALYZING", message: "Matching products..." });

    const updates = [];
    const unmatchedLocalIds = [];
    const matchedZohoItemIds = new Set();

    // Prevent duplicate zohoItemId assignments on @unique constraint
    const assignedZohoIds = new Set(
      dbProducts.map((p) => p.zohoItemId).filter(Boolean)
    );

    for (const p of dbProducts) {
      let matchedZ = null;

      // Tier 1: Match by existing zohoItemId
      if (p.zohoItemId && zohoById.has(String(p.zohoItemId))) {
        matchedZ = zohoById.get(String(p.zohoItemId));
      }
      // Tier 2: Match by SKU / itemCode
      else if (p.itemCode && zohoBySku.has(normalizeCode(p.itemCode))) {
        matchedZ = zohoBySku.get(normalizeCode(p.itemCode));
      }
      // Tier 3: Match by normalized name (essential fallback for items imported without SKU)
      else if (p.name && zohoByName.has(normalizeName(p.name))) {
        matchedZ = zohoByName.get(normalizeName(p.name));
      }

      if (matchedZ) {
        const zId = String(matchedZ.itemId);
        matchedZohoItemIds.add(zId);
        const stock = matchedZ.stock;

        let zohoIdToSet = zId;
        if (!p.zohoItemId && zId) {
          if (!assignedZohoIds.has(zId)) {
            assignedZohoIds.add(zId);
          } else {
            zohoIdToSet = null; // Prevent unique constraint collision on duplicate names
          }
        }

        // Dirty checking: only queue update if any field actually changed
        const stockChanged = p.stock !== stock;
        const inStockChanged = p.inStock !== (stock > 0);
        const idChanged = zohoIdToSet && p.zohoItemId !== zohoIdToSet;
        const statusChanged = p.zohoSyncStatus !== "SYNCED";

        if (stockChanged || inStockChanged || idChanged || statusChanged) {
          updates.push({
            id: p.id,
            stock,
            zohoItemId: zohoIdToSet || p.zohoItemId || null,
          });
          itemsUpdated += 1;
        }

        syncDetails.matchedProducts.push({
          id: p.id,
          name: p.name,
          sku: p.itemCode,
          zohoItemId: zId,
          stock,
        });
      } else {
        unmatchedLocalIds.push(p.id);
      }
    }

    // 4. Execute bulk SQL updates for changed products (500 items per bulk query)
    if (updates.length > 0) {
      updateSyncStatus({
        step: "COMMITTING",
        progress: 88,
        message: `Saving stock updates for ${updates.length.toLocaleString()} modified products...`,
      });

      if (onProgress) {
        onProgress({
          step: "COMMITTING",
          message: `Saving changes for ${updates.length} products...`,
        });
      }

      const CHUNK_SIZE = 500;
      for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
        const chunk = updates.slice(i, i + CHUNK_SIZE);
        const values = chunk
          .map(
            (m) =>
              `('${m.id.replace(/'/g, "''")}', ${m.stock}, ${m.stock > 0}, ${
                m.zohoItemId ? `'${m.zohoItemId.replace(/'/g, "''")}'` : "NULL"
              }, 'SYNCED')`
          )
          .join(",\n");

        const sql = `
          UPDATE "Product" AS p
          SET 
            "stock" = v.stock,
            "inStock" = v.in_stock,
            "zohoItemId" = COALESCE(v.zoho_id, p."zohoItemId"),
            "zohoSyncStatus" = v.sync_status,
            "lastZohoSyncAt" = NOW(),
            "zohoSyncError" = NULL
          FROM (
            VALUES
              ${values}
          ) AS v(id, stock, in_stock, zoho_id, sync_status)
          WHERE p."id" = v.id;
        `;

        await prisma.$executeRawUnsafe(sql);
      }
    }

    // 5. Bulk update unmatched local products with a single query (never zeroes stock)
    if (unmatchedLocalIds.length > 0) {
      await prisma.product.updateMany({
        where: {
          id: { in: unmatchedLocalIds },
          zohoSyncStatus: { not: "NOT_IN_ZOHO" },
        },
        data: {
          zohoSyncStatus: "NOT_IN_ZOHO",
          lastZohoSyncAt: new Date(),
        },
      });
    }

    const durationMs = Date.now() - startTime;

    // 6. Write audit log
    await prisma.zohoSyncLog.create({
      data: {
        syncType: "FULL_SYNC",
        status: "SUCCESS",
        itemsProcessed,
        itemsUpdated,
        itemsFailed: unmatchedLocalIds.length,
        details: {
          durationMs,
          zohoTotal: zohoItems.length,
          dbTotal: dbProducts.length,
          matchedCount: syncDetails.matchedProducts.length,
          unmatchedCount: unmatchedLocalIds.length,
        },
        triggeredBy,
      },
    });

    updateSyncStatus({
      isRunning: false,
      step: "DONE",
      progress: 100,
      message: `Sync completed in ${(durationMs / 1000).toFixed(1)}s! ${syncDetails.matchedProducts.length.toLocaleString()} items linked.`,
      durationMs,
      itemsProcessed,
      itemsUpdated,
    });

    return {
      success: true,
      durationMs,
      zohoTotal: zohoItems.length,
      dbTotal: dbProducts.length,
      matchedCount: syncDetails.matchedProducts.length,
      itemsUpdated,
      unmatchedCount: unmatchedLocalIds.length,
    };
  } catch (error) {
    console.error("Zoho Sync Error:", error);
    itemsFailed += 1;

    updateSyncStatus({
      isRunning: false,
      step: "FAILED",
      progress: 0,
      message: error.message,
    });

    try {
      await prisma.zohoSyncLog.create({
        data: {
          syncType: "FULL_SYNC",
          status: "FAILED",
          itemsProcessed,
          itemsUpdated,
          itemsFailed,
          details: {
            error: error.message,
            durationMs: Date.now() - startTime,
          },
          triggeredBy,
        },
      });
    } catch {
      // Ignore secondary error logging
    }

    throw error;
  } finally {
    isSyncInProgress = false;
    syncLockTimestamp = 0;
  }
}
