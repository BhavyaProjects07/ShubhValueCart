import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

import {categoryWhere} from "@/lib/catalog/categories";

const MAX_FEED_LIMIT = 500;
const DEFAULT_BATCH_SIZE = 18;



/**
 * High-performance cursor-based infinite product loading feed.
 * Deterministic pagination using (createdAt, id), minimal payload projection,
 * and session-capped at 500 products.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const cursor = searchParams.get("cursor"); // Last product ID
    const limit = Math.min(24, Math.max(6, Number(searchParams.get("limit")) || DEFAULT_BATCH_SIZE));
    const sessionCount = Number(searchParams.get("sessionCount")) || 0;
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    // Ceiling check: Stop once 500 products are loaded in the session
    if (sessionCount >= MAX_FEED_LIMIT) {
      return NextResponse.json({
        success: true,
        products: [],
        nextCursor: null,
        hasMore: false,
        loadedCount: sessionCount,
        maxProducts: MAX_FEED_LIMIT,
        message: "You have reached the end of the quick-commerce catalogue feed.",
      });
    }

    // Determine how many items remain before hitting 500
    const remainingAllowed = MAX_FEED_LIMIT - sessionCount;
    const take = Math.min(limit, remainingAllowed);

    // Build Prisma query filter
    const where = {
      store: { isActive: true },
    };

    if (category) where.AND = [await categoryWhere(prisma,category)];

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { itemCode: { contains: q, mode: "insensitive" } },
      ];
    }

    // Cursor-based pagination options
    const queryOptions = {
      where,
      take: take + 1, // Fetch 1 extra to accurately determine hasMore
      orderBy: [
        { inStock: "desc" }, // Prioritize in-stock items
        { createdAt: "desc" },
        { id: "desc" },
      ],
      select: {
        id: true,
        name: true,
        itemCode: true,
        price: true,
        mrp: true,
        stock: true,
        inStock: true,
        images: true,
        category: true,
        subCategory: true,
        rating: {
          select: {
            rating: true,
          },
        },
      },
    };

    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1; // Skip the cursor itself
    }

    const rawProducts = await prisma.product.findMany(queryOptions);

    let hasMore = rawProducts.length > take;
    const productsToReturn = hasMore ? rawProducts.slice(0, take) : rawProducts;

    const nextCursor =
      productsToReturn.length > 0
        ? productsToReturn[productsToReturn.length - 1].id
        : null;

    const newSessionCount = sessionCount + productsToReturn.length;
    if (newSessionCount >= MAX_FEED_LIMIT) {
      hasMore = false;
    }

    // Normalize ratings and discounts for quick-commerce rendering
    const products = productsToReturn.map((p) => {
      const price = Number(p.price) || 0;
      const mrp = Number(p.mrp) || price;
      const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

      let avgRating = 0;
      const reviewCount = p.rating?.length || 0;
      if (reviewCount > 0) {
        const total = p.rating.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
        avgRating = Number((total / reviewCount).toFixed(1));
      }

      return {
        id: p.id,
        name: p.name,
        itemCode: p.itemCode,
        price,
        mrp,
        discount,
        stock: p.stock,
        inStock: p.inStock,
        image: p.images?.[0] || "/placeholder.svg",
        images: p.images || [],
        category: p.category,
        subCategory: p.subCategory,
        rating: avgRating,
        reviewCount,
      };
    });

    return NextResponse.json(
      {
        success: true,
        products,
        nextCursor,
        hasMore,
        loadedCount: newSessionCount,
        maxProducts: MAX_FEED_LIMIT,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/products/feed error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load product feed" },
      { status: 500 }
    );
  }
}

