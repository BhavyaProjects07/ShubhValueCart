import { createHash } from "node:crypto";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import parseExcel from "./parseExcel.js";
import analyzeInventory from "./analyzeInventory.js";
import { InventoryInputError, importOptions } from "./helpers.js";

export async function inventoryStore() {
  const session = await getSession();
  if (!session?.userId) return { status: 401 };
  const seller = await authSeller(session.userId);
  if (seller) return { storeId: seller };
  if (await authAdmin(session.userId)) {
    const store = await prisma.store.findFirst({
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (store) return { storeId: store.id };
  }
  return { status: 403 };
}

async function writePlan(tx, plan, storeId) {
  if (plan.creates.length) await tx.product.createMany({ data: plan.creates });
  if (!plan.updates.length) return;
  // Apply only selected fields in one statement for a full till export.
  await tx.$executeRaw`
    UPDATE "Product" AS p SET
      stock = COALESCE(u.stock, p.stock), "inStock" = COALESCE(u."inStock", p."inStock"),
      price = COALESCE(u.price, p.price), mrp = COALESCE(u.mrp, p.mrp),
      "purchasePrice" = COALESCE(u."purchasePrice", p."purchasePrice"),
      name = COALESCE(u.name, p.name), category = COALESCE(u.category, p.category),
      "subCategory" = COALESCE(u."subCategory", p."subCategory"),
      description = COALESCE(u.description, p.description), images = COALESCE(u.images, p.images),
      "updatedAt" = CURRENT_TIMESTAMP
    FROM jsonb_populate_recordset(NULL::"Product", ${JSON.stringify(plan.updates)}::jsonb) AS u
    WHERE p.id = u.id AND p."storeId" = ${storeId}`;
}

export async function importInventory(request, commit) {
  try {
    const { storeId, status } = await inventoryStore();
    if (!storeId)
      return Response.json({ error: "Store access required." }, { status });
    const form = await request.formData();
    const department = form.get("department") || "general";
    if (!["general", "clothing"].includes(department))
      throw new InventoryInputError("Choose an inventory department.");
    const options = Object.fromEntries(
      importOptions.map(([key]) => [key, form.get(key) === "true"]),
    );
    if (!Object.values(options).some(Boolean))
      throw new InventoryInputError("Select at least one operation.");
    const rows = await parseExcel(form.get("file"));
    const run = async (db) => {
      const products = await db.product.findMany({
        where: {
          OR: [{ storeId }, { itemCode: { in: rows.map((r) => r.itemCode) } }],
        },
        select: {
          id: true,
          storeId: true,
          itemCode: true,
          updatedAt: true,
          stock: true,
          inStock: true,
          price: true,
          mrp: true,
          purchasePrice: true,
          name: true,
          category: true,
          subCategory: true,
          description: true,
          images: true,
        },
      });
      const plan = analyzeInventory(
        rows,
        products,
        storeId,
        department,
        options,
      );
      const token = createHash("sha256")
        .update(JSON.stringify([storeId, department, options, plan]))
        .digest("hex");
      if (commit) {
        if (token !== form.get("token"))
          return Response.json(
            { error: "The preview has changed. Preview this file again." },
            { status: 409 },
          );
        await writePlan(db, plan, storeId);
      }
      return Response.json({ success: true, summary: plan.summary, token });
    };
    return commit
      ? await prisma.$transaction(run, {
          isolationLevel: "Serializable",
          timeout: 60000,
        })
      : await run(prisma);
  } catch (error) {
    if (error instanceof InventoryInputError)
      return Response.json({ error: error.message }, { status: 400 });
    if (["P2034", "P2002"].includes(error.code))
      return Response.json(
        { error: "Inventory changed. Preview again." },
        { status: 409 },
      );
    console.error("Inventory import failed", error.code || error.name);
    return Response.json(
      { error: "Inventory could not be processed. Please try again." },
      { status: 500 },
    );
  }
}
