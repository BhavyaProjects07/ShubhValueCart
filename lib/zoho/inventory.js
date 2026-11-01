import { zohoPost, zohoGet } from "./client";

/**
 * Creates an Inventory Adjustment in Zoho Inventory.
 *
 * @param {Object} params
 * @param {string} [params.date] - YYYY-MM-DD (defaults to today)
 * @param {string} params.reason - Explanation (e.g. "Website Order #123", "Physical Count Correction")
 * @param {string} [params.description]
 * @param {Array<{ itemId: string, quantityAdjusted: number, unit?: string }>} params.lineItems
 *   quantityAdjusted: positive to add stock, negative to reduce stock
 * @param {string} [params.adjustmentType="quantity"] - "quantity" or "value"
 */
export async function createInventoryAdjustment({
  date = new Date().toISOString().split("T")[0],
  reason = "Stock Adjustment via Shubh Value Cart",
  description = "",
  lineItems = [],
  adjustmentType = "quantity",
}) {
  if (!lineItems || lineItems.length === 0) {
    throw new Error("Cannot create inventory adjustment without line items.");
  }

  // Format line items for Zoho's expected payload:
  // line_items: [ { item_id: "...", quantity_adjusted: -2 } ]
  const formattedLineItems = lineItems.map((item) => ({
    item_id: item.itemId,
    quantity_adjusted: Number(item.quantityAdjusted),
    ...(item.unit ? { unit: item.unit } : {}),
  }));

  const payload = {
    adjustment_type: adjustmentType,
    date,
    reason,
    description,
    line_items: formattedLineItems,
  };

  const response = await zohoPost("/inventoryadjustments", payload);

  return {
    adjustmentId: response.inventory_adjustment?.inventory_adjustment_id,
    date: response.inventory_adjustment?.date,
    reason: response.inventory_adjustment?.reason,
    raw: response.inventory_adjustment,
  };
}

/**
 * Fetch recent inventory adjustments from Zoho Inventory.
 */
export async function fetchInventoryAdjustments(page = 1, perPage = 20) {
  const response = await zohoGet("/inventoryadjustments", {
    page: String(page),
    per_page: String(perPage),
  });

  return {
    adjustments: response.inventory_adjustments || [],
    pageContext: response.page_context || {},
  };
}

