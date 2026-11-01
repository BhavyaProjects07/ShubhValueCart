import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import prisma from "@/lib/prisma";

export async function GET(request) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSeller = await authSeller(userId);
    const isAdmin = await authAdmin(userId);

    if (!isSeller && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 25));
    const skip = (page - 1) * limit;

    const search = (searchParams.get("search") || "").trim();
    const filter = searchParams.get("filter") || "all"; // all | in_stock | out_of_stock | low_stock | unmapped

    let where = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { itemCode: { contains: search, mode: "insensitive" } },
      ];
    }

    if (filter === "in_stock") {
      where.stock = { gt: 0 };
    } else if (filter === "out_of_stock") {
      where.stock = { lte: 0 };
    } else if (filter === "low_stock") {
      where.stock = { gt: 0, lte: 5 };
    } else if (filter === "unmapped") {
      where.zohoItemId = null;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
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
          zohoItemId: true,
          zohoSyncStatus: true,
          lastZohoSyncAt: true,
        },
        orderBy: { updatedAt: "desc" },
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
    console.error("GET /api/zoho/items error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

