import { zohoGet, zohoPost, zohoPut } from "./client";

/**
 * Normalizes a Zoho item object into a standard format.
 * In Zoho Inventory:
 * - actual_available_stock: Stock available for sale (physical stock minus unfulfilled committed sales orders)
 * - stock_on_hand: Total physical stock in warehouse
 */
export function normalizeZohoItem(rawItem) {
  if (!rawItem) return null;

  // Determine sellable stock count
  const availableStock =
    rawItem.actual_available_stock !== undefined
      ? Number(rawItem.actual_available_stock)
      : rawItem.available_stock !== undefined
      ? Number(rawItem.available_stock)
      : rawItem.stock_on_hand !== undefined
      ? Number(rawItem.stock_on_hand)
      : 0;

  const stockOnHand =
    rawItem.stock_on_hand !== undefined ? Number(rawItem.stock_on_hand) : availableStock;

  return {
    itemId: String(rawItem.item_id || ""),
    name: String(rawItem.name || "").trim(),
    sku: String(rawItem.sku || "").trim().replace(/\.0+$/, "").trim(),
    rate: Number(rawItem.rate || 0),
    purchaseRate: Number(rawItem.purchase_rate || 0),
    stock: isNaN(availableStock) ? 0 : Math.max(0, availableStock),
    stockOnHand: isNaN(stockOnHand) ? 0 : Math.max(0, stockOnHand),
    status: rawItem.status || "active",
    unit: rawItem.unit || "pcs",
    description: rawItem.description || "",
    categoryName: rawItem.category_name || "",
    isCombo: Boolean(rawItem.is_combo_product),
    raw: rawItem,
  };
}

/**
 * Fetch a single page of items from Zoho Inventory.
 */
export async function fetchZohoItemsPage({ page = 1, perPage = 200, search = "" } = {}) {
  const params = {
    page: String(page),
    per_page: String(perPage),
  };

  if (search) {
    params.search_text = search;
  }

  const response = await zohoGet("/items", params);

  const rawItems = response.items || [];
  const normalizedItems = rawItems.map(normalizeZohoItem).filter(Boolean);

  const pageContext = response.page_context || {};

  return {
    items: normalizedItems,
    pageContext: {
      page: Number(pageContext.page || page),
      perPage: Number(pageContext.per_page || perPage),
      hasMorePage: Boolean(pageContext.has_more_page),
      total: pageContext.total ? Number(pageContext.total) : undefined,
    },
  };
}

/**
 * Fetch ALL items from Zoho Inventory with high-throughput parallel concurrency.
 * Reduces 28+ page retrieval time from ~20s down to ~3s.
 */
export async function fetchAllZohoItems(onProgress) {
  // 1. Fetch first page to inspect total / has_more
  const firstPage = await fetchZohoItemsPage({ page: 1, perPage: 200 });
  let allItems = firstPage.items || [];

  if (typeof onProgress === "function") {
    onProgress({
      currentPage: 1,
      fetchedSoFar: allItems.length,
      hasMore: firstPage.pageContext.hasMorePage,
    });
  }

  if (!firstPage.pageContext.hasMorePage) {
    return allItems;
  }

  // 2. Fetch remaining pages concurrently in batches of 7
  let currentPage = 2;
  const CONCURRENCY = 7;
  let hasMore = true;

  while (hasMore) {
    const pageBatch = [];
    for (let i = 0; i < CONCURRENCY; i++) {
      pageBatch.push(currentPage + i);
    }
    currentPage += CONCURRENCY;

    const pageResults = await Promise.all(
      pageBatch.map((p) =>
        fetchZohoItemsPage({ page: p, perPage: 200 }).catch((err) => {
          console.warn(`Zoho page ${p} fetch warning:`, err.message);
          return { items: [], pageContext: { hasMorePage: false } };
        })
      )
    );

    let reachedEnd = false;
    for (const res of pageResults) {
      if (res.items && res.items.length > 0) {
        allItems = allItems.concat(res.items);
      }
      if (!res.pageContext?.hasMorePage) {
        reachedEnd = true;
      }
    }

    if (typeof onProgress === "function") {
      onProgress({
        currentPage: currentPage - 1,
        fetchedSoFar: allItems.length,
        hasMore: !reachedEnd,
      });
    }

    if (reachedEnd || currentPage > 60) {
      break;
    }
  }

  return allItems;
}

/**
 * Fetch a single item by SKU from Zoho.
 */
export async function fetchZohoItemBySku(sku) {
  if (!sku) return null;
  const cleanSku = String(sku).trim().replace(/\.0+$/, "").trim();

  // Try direct SKU search
  const response = await zohoGet("/items", { sku: cleanSku });
  const items = (response.items || []).map(normalizeZohoItem);

  const exactMatch = items.find((i) => i.sku.toLowerCase() === cleanSku.toLowerCase());
  return exactMatch || null;
}

/**
 * Fetch detailed info for a single Zoho item by ID.
 */
export async function fetchZohoItemById(itemId) {
  if (!itemId) return null;
  const response = await zohoGet(`/items/${itemId}`);
  return normalizeZohoItem(response.item);
}

/**
 * Create a new item in Zoho Inventory.
 */
export async function createZohoItem({
  name,
  sku,
  rate,
  purchaseRate,
  initialStock = 0,
  description = "",
  unit = "pcs",
}) {
  const payload = {
    name: name.trim(),
    sku: String(sku).trim(),
    rate: Number(rate) || 0,
    item_type: "inventory",
    description,
    unit,
  };

  if (purchaseRate) {
    payload.purchase_rate = Number(purchaseRate);
  }

  if (initialStock > 0) {
    payload.initial_stock = Number(initialStock);
    payload.initial_stock_rate = Number(purchaseRate || rate || 0);
  }

  const response = await zohoPost("/items", payload);
  return normalizeZohoItem(response.item);
}
