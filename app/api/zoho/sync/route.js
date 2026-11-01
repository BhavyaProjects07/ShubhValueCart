import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import {
  syncZohoInventory,
  resetSyncLock,
  isZohoSyncInProgress,
  getSyncStatus,
} from "@/lib/zoho/sync";
import prisma from "@/lib/prisma";

export async function POST(request) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSeller = await authSeller(userId);
    const isAdmin = await authAdmin(userId);

    if (!isSeller && !isAdmin) {
      return NextResponse.json(
        { error: "Forbidden: Admin or Seller access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get("force_reset") === "true") {
      resetSyncLock();
      return NextResponse.json({
        success: true,
        message: "Sync lock reset successfully.",
        syncStatus: getSyncStatus(),
      });
    }

    // If another sync is actively running, inform client cleanly without error
    if (isZohoSyncInProgress()) {
      return NextResponse.json({
        success: true,
        inProgress: true,
        syncStatus: getSyncStatus(),
        message:
          "A synchronization job is already running in the background. Tracking progress...",
      });
    }

    // Run synchronization
    const result = await syncZohoInventory({ triggeredBy: userId });

    return NextResponse.json({
      success: true,
      inProgress: false,
      message: `Inventory synchronized! ${result.matchedCount} items linked with Zoho (${result.itemsUpdated} updated) in ${(
        result.durationMs / 1000
      ).toFixed(1)}s.`,
      result,
      syncStatus: getSyncStatus(),
    });
  } catch (error) {
    console.error("POST /api/zoho/sync error:", error.message);
    const isConflict = error.message?.includes("already in progress");
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to synchronize inventory",
        syncStatus: getSyncStatus(),
      },
      { status: isConflict ? 409 : 500 }
    );
  }
}

export async function GET(request) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSeller = await authSeller(userId);
    const isAdmin = await authAdmin(userId);

    if (!isSeller && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get("limit")) || 10;

    const [logs, syncStatus] = await Promise.all([
      prisma.zohoSyncLog.findMany({
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      Promise.resolve(getSyncStatus()),
    ]);

    return NextResponse.json({
      logs,
      isRunning: syncStatus.isRunning,
      syncStatus,
    });
  } catch (error) {
    console.error("GET /api/zoho/sync error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
