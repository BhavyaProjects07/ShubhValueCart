import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import { createInventoryAdjustment } from "@/lib/zoho/inventory";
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
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { productId, quantityAdjusted, reason, description } = await request.json();

    if (!productId || quantityAdjusted === undefined || Number(quantityAdjusted) === 0) {
      return NextResponse.json(
        { error: "productId and non-zero quantityAdjusted are required." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const qty = Number(quantityAdjusted);
    const newStock = Math.max(0, Number(product.stock) + qty);

    let zohoAdjustmentResult = null;

    // If product is mapped to a Zoho item, trigger Zoho inventory adjustment
    if (product.zohoItemId) {
      try {
        zohoAdjustmentResult = await createInventoryAdjustment({
          reason: reason || "Manual stock adjustment via Admin Panel",
          description: description || `Adjustment for SKU ${product.itemCode} (${product.name})`,
          lineItems: [
            {
              itemId: product.zohoItemId,
              quantityAdjusted: qty,
            },
          ],
        });
      } catch (zohoErr) {
        console.error("Zoho adjustment failed:", zohoErr.message);
        return NextResponse.json(
          {
            error: `Failed to record adjustment in Zoho Inventory: ${zohoErr.message}`,
          },
          { status: 502 }
        );
      }
    }

    // Update local database stock
    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        stock: newStock,
        inStock: newStock > 0,
        lastZohoSyncAt: new Date(),
      },
    });

    // Write audit log
    await prisma.zohoSyncLog.create({
      data: {
        syncType: "MANUAL_ADJUSTMENT",
        status: "SUCCESS",
        itemsProcessed: 1,
        itemsUpdated: 1,
        details: {
          productId,
          itemCode: product.itemCode,
          zohoItemId: product.zohoItemId,
          previousStock: product.stock,
          adjustment: qty,
          newStock,
          reason,
          zohoAdjustmentId: zohoAdjustmentResult?.adjustmentId || null,
        },
        triggeredBy: userId,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Stock successfully adjusted by ${qty > 0 ? `+${qty}` : qty}. New stock: ${newStock}`,
      product: updatedProduct,
      zohoAdjustment: zohoAdjustmentResult,
    });
  } catch (error) {
    console.error("POST /api/zoho/adjustments error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process adjustment" },
      { status: 500 }
    );
  }
}

