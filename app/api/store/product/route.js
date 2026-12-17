import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { dashboardStore } from "@/lib/dashboardStore";
import { saveWithImages, storeError, StoreInputError } from "@/lib/storeImages";

export async function POST(request) {
  try {
    const { storeId, status } = await dashboardStore();
    if (!storeId) return Response.json({ error: "Store access required." }, { status });
    const form = await request.formData();
    const itemCode = form.get("itemCode")?.trim();
    const name = form.get("name")?.trim();
    const description = form.get("description")?.trim();
    const category = form.get("category")?.trim();
    const stock = Number(form.get("stock") || 0);
    const price = Number(form.get("price"));
    const mrp = Number(form.get("mrp"));
    if (!itemCode || !name || !category || !description)
      throw new StoreInputError("Enter an item code, name, description and category.");
    if (![price, mrp].every(n => Number.isFinite(n) && n >= 0) || !Number.isInteger(stock) || stock < 0)
      throw new StoreInputError("Check the price, MRP and stock quantity.");
    if (await prisma.product.findUnique({ where: { itemCode }, select: { id: true } }))
      throw new StoreInputError("That item code already exists.", 409);
    const hasSizes = form.get("hasSizes") === "true";
    const sizes = hasSizes && form.get("sizes") ? JSON.parse(form.get("sizes")) : null;
    const imageUrl = form.get("imageUrl")?.trim();
    await saveWithImages(async upload => {
      const images = [];
      if (imageUrl) images.push(imageUrl);
      else for (const file of form.getAll("images"))
        images.push((await upload(file, "products", 800)).url);
      await prisma.product.create({ data: {
        storeId, itemCode, name, description, category, stock, price, mrp, hasSizes, sizes,
        images: images.length ? images : ["/placeholder.svg"],
        subCategory: form.get("subCategory")?.trim() || "",
        offlineSoldQuantity: Number(form.get("offlineSoldQuantity") || 0),
        inStock: stock > 0,
      } });
    });
    return Response.json({ message: "Product added successfully" }, { status: 201 });
  } catch (error) {
    return storeError(error);
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);

    // ---------------- QUERY PARAMS ----------------
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 20;
    const skip = (page - 1) * limit;

    const search = searchParams.get("search") || "";
    const category = searchParams.get("category");
    const minPrice = Number(searchParams.get("minPrice")) || 0;
    const maxPrice = Number(searchParams.get("maxPrice")) || 1000000;
    const inStock = searchParams.get("inStock");
    const sort = searchParams.get("sort") || "latest";
    const hasSizes = searchParams.get("hasSizes");
const subCategory = searchParams.get("subCategory") || "";

    // ---------------- STORE ----------------
    const { storeId, status } = await dashboardStore();
    if (!storeId) return Response.json({ error: "Store access required." }, { status });

    // ---------------- FILTER OBJECT ----------------
    let where = {
      storeId,
      price: {
        gte: minPrice,
        lte: maxPrice,
      },
    };

    // 🔍 SEARCH (LIKE)
    if (search) {
  where.OR = [
    {
      name: {
        contains: search,
        mode: "insensitive",
      },
    },
    {
      itemCode: {
        contains: search,
        mode: "insensitive",
      },
    },
  ];
}

    // 📂 CATEGORY
    if (category) {
      where.category = category;
    }

    if (subCategory) {
  where.subCategory = subCategory;
}

    // 📦 STOCK
    if (inStock === "true") {
      where.inStock = true;
    }

    // 📏 SIZES
    if (hasSizes === "true") {
      where.hasSizes = true;
    }

    // ---------------- SORTING ----------------
    let orderBy = { createdAt: "desc" };

    if (sort === "price_low_high") {
      orderBy = { price: "asc" };
    } else if (sort === "price_high_low") {
      orderBy = { price: "desc" };
    } else if (sort === "oldest") {
      orderBy = { createdAt: "asc" };
    }

    // ---------------- QUERY ----------------
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),

      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error("GET PRODUCTS ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}