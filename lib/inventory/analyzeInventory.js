import { departmentOf } from "../catalog/categories.js";
import { InventoryInputError, normalizeItemCode } from "./helpers.js";

function number(row, field, label, required = false) {
  const text = row[field];
  if (!text && text !== 0 && !required) return undefined;
  const value = Number(
    String(text ?? "").replace(/^(\d{1,3}(,\d{3})+)(\.\d+)?$/, (s) =>
      s.replaceAll(",", ""),
    ),
  );
  if (
    text == null ||
    text === "" ||
    !Number.isFinite(value) ||
    value < 0 ||
    (field === "stock" && (!Number.isInteger(value) || value > 2147483647))
  )
    throw new InventoryInputError(
      `Row ${row.line}: enter a valid ${label} for ${row.itemCode}.`,
    );
  return value;
}

export default function analyzeInventory(
  rows,
  products,
  storeId,
  department,
  options,
) {
  const byCode = new Map(
    products.map((p) => [normalizeItemCode(p.itemCode), p]),
  );
  const creates = [],
    updates = [];
  const summary = { created: 0, updated: 0, unchanged: 0, skipped: 0 };
  for (const row of rows) {
    const current = byCode.get(row.itemCode);
    if (current && current.storeId !== storeId)
      throw new InventoryInputError(
        `Row ${row.line}: item code is unavailable for this store.`,
      );
    if (
      (current && departmentOf(current) !== department) ||
      (!current && (!options.importNew || departmentOf(row) !== department))
    ) {
      summary.skipped++;
      continue;
    }
    const data = {};
    if (!current || options.updateQty) {
      data.stock = number(row, "stock", "whole Qty", true);
      data.inStock = data.stock > 0;
    }
    if (!current || options.updatePrices) {
      const price = number(row, "price", "Selling Price", !current);
      const mrp = number(row, "mrp", "MRP") ?? (!current ? price : undefined);
      const cost = number(row, "purchasePrice", "Purchase Price");
      if (price !== undefined) data.price = price;
      if (mrp !== undefined) data.mrp = mrp;
      if (cost !== undefined) data.purchasePrice = cost;
    }
    if (!current || options.updateDetails) {
      if (!current && (!row.name || !row.category))
        throw new InventoryInputError(
          `Row ${row.line}: new products require Name and Category.`,
        );
      for (const key of ["name", "category", "subCategory", "description"]) {
        if (row[key] || !current) data[key] = row[key] || "";
      }
      if (row.image && !/^https?:\/\/[^\s]+$/i.test(row.image))
        throw new InventoryInputError(
          `Row ${row.line}: enter a valid Image URL.`,
        );
      if (row.image || !current) data.images = row.image ? [row.image] : [];
      if (departmentOf({ ...current, ...data }) !== department)
        throw new InventoryInputError(
          `Row ${row.line}: this category belongs in the other inventory.`,
        );
    }
    if (!current) {
      creates.push({ itemCode: row.itemCode, storeId, ...data });
      summary.created++;
      continue;
    }
    const changes = Object.fromEntries(
      Object.entries(data).filter(
        ([k, v]) => JSON.stringify(v) !== JSON.stringify(current[k]),
      ),
    );
    if (Object.keys(changes).length) {
      updates.push({ id: current.id, version: current.updatedAt, ...changes });
      summary.updated++;
    } else summary.unchanged++;
  }
  return { creates, updates, summary };
}
