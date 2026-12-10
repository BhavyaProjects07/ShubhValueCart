import { categoryWhere } from "./categories.js";

const include = {
  rating: {
    include: { user: { select: { id: true, name: true, image: true } } },
  },
  store: { select: { id: true, name: true, username: true } },
};
const orderings = {
  latest: [{ createdAt: "desc" }, { id: "asc" }],
  price_low_high: [{ price: "asc" }, { id: "asc" }],
  price_high_low: [{ price: "desc" }, { id: "asc" }],
};

export async function shopProducts(db, params) {
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, parseInt(params.get("limit"), 10) || 50),
  );
  const skip = (page - 1) * limit;
  const where = {
    store: { isActive: true },
    inStock: true,
    stock: { gt: 0 },
    AND: [],
  };
  const category = params.get("category");
  if (category) where.AND.push(await categoryWhere(db, category));
  if (params.get("subCategory"))
    where.subCategory = {
      equals: params.get("subCategory"),
      mode: "insensitive",
    };
  if (params.get("storeId")) where.storeId = params.get("storeId");
  const search = params.get("search")?.trim();
  for (const word of (search || "").split(/\s+/).filter(Boolean)) {
    where.AND.push({
      OR: ["name", "category", "subCategory", "itemCode", "description"].map(
        (key) => ({ [key]: { contains: word, mode: "insensitive" } }),
      ),
    });
  }
  where.price = {};
  for (const [key, bound] of [
    ["minPrice", "gte"],
    ["maxPrice", "lte"],
  ]) {
    const value = params.get(key);
    if (value && Number.isFinite(Number(value)))
      where.price[bound] = Math.max(0, Number(value));
  }
  const discount =
    Number(params.get("minDiscount")) ||
    (params.get("filter") === "deals" ? 1 : 0);
  const rating = Number(params.get("minRating")) || 0;
  const sort = params.get("sort");
  const orderBy = Object.hasOwn(orderings, sort)
    ? orderings[sort]
    : orderings.latest;
  if (rating > 0) {
    const rated = await db.rating.groupBy({
      by: ["productId"],
      having: { rating: { _avg: { gte: rating } } },
    });
    where.id = { in: rated.map((r) => r.productId) };
  }
  if (discount > 0) {
    const candidates = await db.product.findMany({
      where,
      select: { id: true, price: true, mrp: true },
    });
    where.id = {
      in: candidates
        .filter((p) => p.mrp > 0 && (p.mrp - p.price) * 100 >= discount * p.mrp)
        .map((p) => p.id),
    };
  }
  const [products, total] = await Promise.all([
    db.product.findMany({ where, orderBy, skip, take: limit, include }),
    db.product.count({ where }),
  ]);
  return {
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
