import * as XLSX from "xlsx";
import { InventoryInputError, normalizeItemCode } from "./helpers.js";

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
  if (!sheet) throw new InventoryInputError("The workbook has no worksheet.");
  const grid = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: "",
    blankrows: true,
  });
  const headers = (grid.shift() || []).map((v) =>
    String(v)
      .toLowerCase()
      .trim()
      .replace(/[_\s]+/g, " "),
  );
  if (!headers.includes("item code"))
    throw new InventoryInputError(
      "Put Item Code in the first row of the first sheet.",
    );
  const codeColumn = headers.indexOf("item code");
  const start = XLSX.utils.decode_range(sheet["!ref"]).s;
  const seen = new Set();
  const rows = [];
  for (const [index, cells] of grid.entries()) {
    if (!cells.some((cell) => String(cell).trim())) continue;
    const row = Object.fromEntries(
      headers.map((header, i) => [header, String(cells[i] ?? "").trim()]),
    );
    const line = start.r + index + 2;
    const codeCell =
      sheet[XLSX.utils.encode_cell({ r: line - 1, c: start.c + codeColumn })];
    const itemCode = normalizeItemCode(codeCell?.w || row["item code"]);
    if (!itemCode || seen.has(itemCode))
      throw new InventoryInputError(
        `Row ${line}: ${itemCode ? "duplicate Item Code " + itemCode : "missing Item Code"}.`,
      );
    seen.add(itemCode);
    rows.push({
      line,
      itemCode,
      name: row.name || row.products,
      category: row["parent category"] || row.category,
      subCategory:
        row["sub category"] || (row["parent category"] ? row.category : ""),
      stock: row.qty,
      price: row["selling price"],
      mrp: row.mrp,
      purchasePrice: row["purchase price"],
      description: row.description,
      image: row["image url"] || row.images,
    });
  }
  if (!rows.length)
    throw new InventoryInputError("The worksheet contains no product rows.");
  return rows;
}
