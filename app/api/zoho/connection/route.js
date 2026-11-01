import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import { getZohoConfig } from "@/lib/zoho/auth";
import { zohoGet } from "@/lib/zoho/client";
import prisma from "@/lib/prisma";

export async function GET() {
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

    const config = getZohoConfig();

    if (!config.isConfigured) {
      return NextResponse.json({
        connected: false,
        error: "Zoho credentials incomplete in environment variables.",
        config,
      });
    }

    // Test API connectivity by fetching organization info
    let orgDetails = null;
    let connectivityError = null;

    try {
      const orgResponse = await zohoGet("/organizations");
      const orgs = orgResponse.organizations || [];
      const currentOrg = orgs.find(
        (o) => String(o.organization_id) === String(config.organizationId)
      ) || orgs[0];

      if (currentOrg) {
        orgDetails = {
          organizationId: currentOrg.organization_id,
          name: currentOrg.name,
          currency: currentOrg.currency_symbol || "₹",
          country: currentOrg.country || "India",
          isDefault: currentOrg.is_default_org,
        };
      }
    } catch (err) {
      connectivityError = err.message;
    }

    // Fetch latest sync log
    const lastSyncLog = await prisma.zohoSyncLog.findFirst({
      orderBy: { createdAt: "desc" },
    });

    // Counts from database
    const [totalProducts, mappedProducts, syncedProducts, outOfStockProducts, lowStockProducts] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { zohoItemId: { not: null } } }),
      prisma.product.count({ where: { zohoSyncStatus: "SYNCED" } }),
      prisma.product.count({ where: { stock: 0 } }),
      prisma.product.count({ where: { stock: { gt: 0, lte: 5 } } }),
    ]);

    return NextResponse.json({
      connected: !connectivityError,
      organization: orgDetails,
      organizationId: config.organizationId,
      error: connectivityError,
      lastSync: lastSyncLog,
      stats: {
        totalProducts,
        mappedProducts,
        syncedProducts,
        outOfStockProducts,
        lowStockProducts,
      },
    });
  } catch (error) {
    console.error("GET /api/zoho/connection error:", error);
    return NextResponse.json(
      { connected: false, error: error.message || "Failed to check connection" },
      { status: 500 }
    );
  }
}

