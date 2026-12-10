export class InventoryInputError extends Error {}

export const importOptions = [
  [
    "updateQty",
    "Set quantities",
    "Replace stock with the Qty in the file. Zero marks an item sold out.",
  ],
  [
    "importNew",
    "Add new products",
    "Create missing item codes in this department.",
  ],
  [
    "updatePrices",
    "Update prices",
    "Apply the supplied selling price, MRP and purchase price.",
  ],
  [
    "updateDetails",
    "Update product details",
    "Apply supplied names, categories, descriptions and product images.",
  ],
];

export const columns = [
  [
    "Item Code",
    "Unique SKU for every row. Format as text to preserve leading zeros.",
  ],
  ["Name", "Required for new items. Products is also accepted."],
  [
    "Category",
    "Required for new items. Use Clothing or Fashion for apparel, or a recognized clothing type such as Frocks.",
  ],
  [
    "Sub Category",
    "Optional product type, such as T-shirts or Dal. With Parent_Category, Category becomes the subcategory.",
  ],
  [
    "Qty",
    "Whole units, zero or more. Required for new items and quantity updates.",
  ],
  ["Selling Price", "Unit selling price in rupees. Required for new items."],
  ["MRP", "Optional list price. Defaults to Selling Price for new items."],
  ["Purchase Price", "Optional unit cost in rupees."],
  ["Description", "Optional product description."],
  ["Image URL", "Optional HTTP or HTTPS image link. Images is also accepted."],
];

export function normalizeItemCode(value) {
  return String(value ?? "")
    .trim()
    .replace(/\.0+$/, "");
}
