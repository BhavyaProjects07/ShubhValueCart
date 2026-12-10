import prisma from "@/lib/prisma";
import { inventoryStore } from "@/lib/inventory/syncInventory";
import { categoryWhere } from "@/lib/catalog/categories";

export async function GET(request) {
  const { storeId, status } = await inventoryStore();
  if (!storeId)
    return Response.json({ error: "Store access required." }, { status });
  const params = new URL(request.url).searchParams;
  const clothing = await categoryWhere(prisma, "clothing");
  const q = params.get("search")?.trim();
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const where = {
    storeId,
    AND: [
      params.get("department") === "clothing" ? clothing : { NOT: clothing },
    ],
  };
  if (q)
    where.AND.push({
      OR: ["name", "itemCode"].map((key) => ({
        [key]: { contains: q, mode: "insensitive" },
      })),
    });
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        itemCode: true,
        category: true,
        stock: true,
        price: true,
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 20,
      skip: (page - 1) * 20,
    }),
  ]);
  return Response.json({ products, total });
}
