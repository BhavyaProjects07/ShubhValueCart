import * as XLSX from "xlsx";
import { InventoryInputError, normalizeItemCode } from "./helpers.js";

const COLUMN_ALIASES = {
  itemCode: ["itemcode", "sku", "skucode", "productcode", "barcode"],
  name: ["name", "products", "product", "productname", "itemname"],
  parentCategory: ["parentcategory", "maincategory"],
  category: ["category", "categoryname"],
  subCategory: ["subcategory", "childcategory"],
  stock: ["qty", "quantity", "stock", "currentstock", "closingstock"],
  price: ["sellingprice", "price", "saleprice"],
  mrp: ["mrp", "listprice", "maxretailprice"],
  purchasePrice: ["purchaseprice", "costprice", "landingcost"],
  description: ["description", "productdescription", "shortdescription"],
  image: ["imageurl", "images", "image", "photourl"],
  batchNo: ["batchno", "batchnumber"],
  batchIsActive: ["batchisactive", "isbatchactive"],
};

function compactHeader(value) {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function resolveColumns(headerCells) {
  const normalized = headerCells.map(compactHeader);
  const resolved = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    for (const alias of aliases) {
      const idx = normalized.indexOf(alias);
      if (idx !== -1) {
        resolved[field] = idx;
        break;
      }
    }
  }
  return resolved;
}

function readCell(cells, idx) {
  return idx !== undefined ? String(cells[idx] ?? "").trim() : "";
}

function parseBatchQuantity(rawValue, line, itemCode) {
  const text = String(rawValue ?? "")
    .trim()
    .replace(/^(\d{1,3}(,\d{3})+)(\.\d+)?$/, (s) => s.replaceAll(",", ""));
  if (text === "") return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0 || value > 2147483647) {
    throw new InventoryInputError(
      `Row ${line}: enter a valid whole Qty for ${itemCode}.`,
    );
  }
  return value;
}

function isBatchRowActive(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  return ["yes", "true", "1", "y", "active"].includes(normalized);
}

export default async function parseExcel(file) {
  if (!file?.arrayBuffer || !/\.(xlsx|xls|csv)$/i.test(file.name))
    throw new InventoryInputError("Choose an .xlsx, .xls or .csv file.");
  let sheet;
  try {
    const book = XLSX.read(Buffer.from(await file.arrayBuffer()), {
      type: "buffer",
      raw: true,
    });
    sheet = book.Sheets[book.SheetNames[0]];
  } catch {
    throw new InventoryInputError("The workbook could not be read.");
  }
  if (!sheet || !sheet["!ref"])
    throw new InventoryInputError("The workbook has no worksheet.");

  const grid = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: "",
    blankrows: true,
  });

  // Scan top rows so reports with title/blank leading rows or reordered columns still match.
  let headerRowIdx = -1;
  let cols = {};
  const scanLimit = Math.min(grid.length, 15);
  for (let i = 0; i < scanLimit; i++) {
    const candidate = resolveColumns(grid[i] || []);
    if (candidate.itemCode !== undefined) {
      headerRowIdx = i;
      cols = candidate;
      break;
    }
  }

  if (headerRowIdx === -1)
    throw new InventoryInputError(
      "Put Item Code in the first row of the first sheet.",
    );

  const start = XLSX.utils.decode_range(sheet["!ref"]).s;
  const hasBatchColumns =
    cols.batchNo !== undefined || cols.batchIsActive !== undefined;

  const seen = new Set();
  const rows = [];
  const batchByCode = new Map();

  for (let rawIdx = headerRowIdx + 1; rawIdx < grid.length; rawIdx++) {
    const cells = grid[rawIdx] || [];
    if (!cells.some((cell) => String(cell).trim())) continue;

    const line = start.r + rawIdx + 1;
    const codeCell =
      sheet[
        XLSX.utils.encode_cell({ r: line - 1, c: start.c + cols.itemCode })
      ];
    const itemCode = normalizeItemCode(
      codeCell?.w || readCell(cells, cols.itemCode),
    );
    if (!itemCode) {
      throw new InventoryInputError(`Row ${line}: missing Item Code.`);
    }

    const parentCategory = readCell(cells, cols.parentCategory);
    const categoryCell = readCell(cells, cols.category);
    const subCategoryCell = readCell(cells, cols.subCategory);

    const parsedRow = {
      line,
      itemCode,
      name: readCell(cells, cols.name),
      category: parentCategory || categoryCell,
      subCategory: subCategoryCell || (parentCategory ? categoryCell : ""),
      stock: readCell(cells, cols.stock),
      price: readCell(cells, cols.price),
      mrp: readCell(cells, cols.mrp),
      purchasePrice: readCell(cells, cols.purchasePrice),
      description: readCell(cells, cols.description),
      image: readCell(cells, cols.image),
    };

    if (!hasBatchColumns) {
      if (seen.has(itemCode)) {
        throw new InventoryInputError(
          `Row ${line}: duplicate Item Code ${itemCode}.`,
        );
      }
      seen.add(itemCode);
      rows.push(parsedRow);
      continue;
    }

    // POS batch exports repeat ItemCode across batch rows: aggregate stock & prefer active batch details.
    const activeBatch = isBatchRowActive(readCell(cells, cols.batchIsActive));
    const batchQty = parseBatchQuantity(parsedRow.stock, line, itemCode);
    const existing = batchByCode.get(itemCode);

    if (!existing) {
      const entry = {
        ...parsedRow,
        _totalStock: batchQty ?? 0,
        _hasStockValue: batchQty !== null,
        _hasActiveBatch: activeBatch,
      };
      batchByCode.set(itemCode, entry);
      rows.push(entry);
    } else {
      if (batchQty !== null) {
        existing._totalStock += batchQty;
        existing._hasStockValue = true;
      }
      if (activeBatch && !existing._hasActiveBatch) {
        existing._hasActiveBatch = true;
        for (const field of [
          "name",
          "category",
          "subCategory",
          "price",
          "mrp",
          "purchasePrice",
          "description",
          "image",
        ]) {
          if (parsedRow[field]) existing[field] = parsedRow[field];
        }
      } else {
        for (const field of [
          "name",
          "category",
          "subCategory",
          "price",
          "mrp",
          "purchasePrice",
          "description",
          "image",
        ]) {
          if (!existing[field] && parsedRow[field]) {
            existing[field] = parsedRow[field];
          }
        }
      }
    }
  }

  if (hasBatchColumns) {
    for (const entry of rows) {
      if (entry._hasStockValue) {
        entry.stock = String(Math.min(2147483647, Math.round(entry._totalStock)));
      }
      delete entry._totalStock;
      delete entry._hasStockValue;
      delete entry._hasActiveBatch;
    }
  }

  if (!rows.length)
    throw new InventoryInputError("The worksheet contains no product rows.");
  return rows;
}
