import { zohoPost, zohoGet } from "./client";
import { createInventoryAdjustment } from "./inventory";

/**
 * Creates a Sales Order in Zoho Inventory.
 * If the user's Zoho token lacks salesorder scopes, gracefully falls back
 * to creating an Inventory Adjustment to guarantee stock deduction.
 */
export async function createZohoOrderRecord({
  orderId,
  customerName = "Online Customer",
  customerEmail = "",
  items = [], // Array<{ itemId: string, quantity: number, rate: number, name?: string }>
}) {
  if (!items || items.length === 0) {
    return { success: false, error: "No items to sync to Zoho." };
  }

  // 1. Attempt official Sales Order first
  try {
    const payload = {
      salesorder_number: `SVC-${orderId.slice(-8).toUpperCase()}`,
      date: new Date().toISOString().split("T")[0],
      reference_number: orderId,
      notes: `Order placed on Shubh Value Cart Website. Customer: ${customerName}`,
      line_items: items.map((it) => ({
        item_id: it.itemId,
        quantity: it.quantity,
        rate: it.rate,
        description: it.name || "",
      })),
    };

    const response = await zohoPost("/salesorders", payload);
    const salesOrder = response.salesorder;

    return {
      success: true,
      type: "SALES_ORDER",
      salesOrderId: salesOrder?.salesorder_id,
      orderNumber: salesOrder?.salesorder_number,
    };
  } catch (err) {
    console.warn(
      "Zoho Sales Order creation failed or scope not granted. Falling back to Inventory Adjustment:",
      err.message
    );

    // 2. Fallback: Deduct stock directly via Inventory Adjustment
    try {
      const adjustment = await createInventoryAdjustment({
        reason: `Website Order #${orderId}`,
        description: `Order placed by ${customerName} (${customerEmail || "No Email"}). Order ID: ${orderId}`,
        lineItems: items.map((it) => ({
          itemId: it.itemId,
          quantityAdjusted: -Math.abs(it.quantity), // Negative to decrement stock
        })),
      });

      return {
        success: true,
        type: "INVENTORY_ADJUSTMENT",
        adjustmentId: adjustment.adjustmentId,
        note: "Fallback to Inventory Adjustment (Sales Order scope not yet active in Zoho Console).",
      };
    } catch (adjustmentErr) {
      console.error("Zoho Inventory Adjustment fallback also failed:", adjustmentErr.message);
      return {
        success: false,
        error: adjustmentErr.message,
      };
    }
  }
}

