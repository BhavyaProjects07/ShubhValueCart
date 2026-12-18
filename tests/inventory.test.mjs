import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as XLSX from "xlsx";
import parseExcel from "../lib/inventory/parseExcel.js";
import plan from "../lib/inventory/analyzeInventory.js";
import { matchesCategory, departmentOf } from "../lib/catalog/categories.js";

const current = {
  id: "1",
  itemCode: "001",
  storeId: "shop",
  stock: 15,
  inStock: true,
  price: 42,
  mrp: 55,
  category: "Staples & Cooking",
  subCategory: "Dal",
  name: "Dal",
};
const csv = (text) => new File([text], "items.csv");
const apply = (rows, options, dept = "general", db = [current]) =>
  plan(rows, db, "shop", dept, options);

test("quantity import preserves zero, leading zeros, prices and omitted items", async () => {
  const rows = await parseExcel(csv("Item Code,Qty\n001,0"));
  const res = apply(rows, { updateQty: true }, "general", [
    current,
    { ...current, id: "2", itemCode: "002" },
  ]);
  assert.deepEqual(res.updates, [
    { id: "1", version: undefined, stock: 0, inStock: false },
  ]);
  assert.deepEqual(res.summary, {
    created: 0,
    updated: 1,
    unchanged: 0,
    skipped: 0,
  });
});
test("price and detail changes are independently selectable", async () => {
  const rows = await parseExcel(
    csv("Item Code,Selling Price,Name\n001,45,New Dal"),
  );
  assert.deepEqual(apply(rows, { updatePrices: true }).updates[0], {
    id: "1",
    version: undefined,
    price: 45,
  });
  assert.deepEqual(apply(rows, { updateDetails: true }).updates[0], {
    id: "1",
    version: undefined,
    name: "New Dal",
  });
});
test("new garments use the clothing inventory and update-only skips new codes", async () => {
  const rows = await parseExcel(
    csv(
      "Item Code,Products,Parent_Category,Category,Selling Price,Qty\nshirt,Tee,Fashion,Shirts,200,4",
    ),
  );
  assert.equal(apply(rows, { importNew: true }).summary.skipped, 1);
  assert.equal(apply(rows, { updateQty: true }, "clothing").summary.skipped, 1);
  const [p] = apply(rows, { importNew: true }, "clothing").creates;
  assert.deepEqual(
    [p.storeId, p.category, p.subCategory, p.stock, p.price, p.mrp],
    ["shop", "Fashion", "Shirts", 4, 200, 200],
  );
});
test("malformed files and rows fail with actionable messages", async () => {
  await assert.rejects(parseExcel(csv("Name,Qty\nTea,1")), /Item Code/);
  await assert.rejects(
    parseExcel(csv("Item Code,Qty\n001,1\n001,2")),
    /Row 3.*duplicate/,
  );
  await assert.rejects(parseExcel(csv("Item Code,Qty\n,3")), /Row 2.*missing/);
  for (const qty of ["", -1, 1.5, "oops"]) {
    assert.throws(
      () =>
        apply([{ itemCode: "001", line: 2, stock: qty }], { updateQty: true }),
      /Row 2/,
    );
  }
  assert.throws(
    () =>
      apply([{ itemCode: "new", line: 2, price: 4, stock: 1 }], {
        importNew: true,
      }),
    /Name and Category/,
  );
});
test("department and store boundaries hold for existing SKUs", () => {
  const row = { line: 2, itemCode: "001", stock: "0", category: "Clothing" };
  assert.equal(apply([row], { updateQty: true }, "clothing").updates.length, 0);
  assert.throws(() => apply([row], { updateDetails: true }), /other inventory/);
  assert.throws(
    () =>
      apply([row], { updateQty: true }, "general", [
        { ...current, storeId: "other" },
      ]),
    /unavailable/,
  );
});
test("category aliases match older labels, current parents, configured names and child labels", () => {
  for (const [category, subCategory, slug] of [
    ["BESAN", "", "groceries"],
    ["Food & Grocery", "NAMKIN", "snacks"],
    ["FROCKS", "", "clothes"],
    ["Fashion", "T-shirts", "clothing"],
    ["Household Essentials", "POOJA ITEMS", "pooja-items"],
    ["Toys & Kids", "CAR TOY", "toys"],
    ["Personal Care", "FACEWASH", "face-care"],
    ["Personal Care", "BATH SOAP", "body-care"],
    ["Home & Cleaning", "DITERGENT", "detergent"],
    ["Food & Grocery", "MAGGI", "instant-food"],
    ["Staples & Cooking", "CHANA DAL", "chana-dal"],
  ])
    assert.ok(matchesCategory({ category, subCategory }, slug));
  assert.ok(matchesCategory(current, "pantry-specials", "Staples & Cooking"));
  assert.equal(departmentOf({ category: "CLOTH CARE" }), "general");
  assert.equal(matchesCategory(current, "snacks"), false);
  assert.equal(matchesCategory({category:"Personal Care",subCategory:"FACEWASH"}, "body-care"), false);
});
test("supplied stock export splits into disjoint general and clothing imports", async () => {
  const filename = "stocks2_with_images.xlsx";
  const rows = await parseExcel(
    new File(
      [await readFile(new URL("../" + filename, import.meta.url))],
      filename,
    ),
  );
  const general = apply(rows, { importNew: true }, "general", []),
    clothes = apply(rows, { importNew: true }, "clothing", []);
  assert.ok(general.creates.length > 0 && clothes.creates.length > 0);
  assert.equal(general.creates.length + clothes.creates.length, rows.length);
  assert.equal(
    new Set([...general.creates, ...clothes.creates].map((p) => p.itemCode))
      .size,
    rows.length,
  );
});

test("formatted Excel cells preserve SKU padding and numeric prices", async () => {
  const sheet = XLSX.utils.aoa_to_sheet([["Item Code", "Selling Price"], [1, 1234.5]]);
  sheet.A2.z = "000";
  sheet.B2.z = "₹#,##0.00";
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Items");
  const rows = await parseExcel(new File([XLSX.write(book,{type:"buffer",bookType:"xlsx"})],"prices.xlsx"));
  assert.equal(rows[0].itemCode,"001");
  assert.equal(apply(rows,{updatePrices:true}).updates[0].price,1234.5);
});

test("reordered columns, compact ItemCode headers, leading rows and POS batch exports parse cleanly", async () => {
  const reordered = await parseExcel(
    csv("Report Title\n\nQty,Selling Price,Category,ItemCode,Name\n7,52,Staples & Cooking,001,New Dal"),
  );
  assert.equal(reordered[0].itemCode, "001");
  assert.equal(reordered[0].stock, "7");
  assert.equal(reordered[0].price, "52");

  const batched = await parseExcel(
    csv("Qty,ItemCode,Batch No,Batch isActive,Name\n1.0,001,B1,No,Dal\n3.0,001,B2,Yes,Dal"),
  );
  assert.equal(batched.length, 1);
  assert.equal(batched[0].stock, "4");
});
