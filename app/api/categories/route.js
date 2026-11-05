import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const configs = await prisma.categoryConfig.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        parentSection: true,
        image: true,
        bgColor: true,
        itemCount: true,
      },
    });

    if (configs.length > 0) {
      return NextResponse.json({
        categories: configs,
      });
    }

    // Fallback if no configs
    return NextResponse.json({
      categories: [
        { name: "Groceries", slug: "groceries" },
        { name: "Snacks & Munchies", slug: "snacks" },
        { name: "Personal Care", slug: "personal-care" },
        { name: "Home Cleaning", slug: "cleaning" },
        { name: "Baby Care", slug: "baby-care" },
        { name: "Kids Toys", slug: "toys" },
        { name: "Household", slug: "household" },
        { name: "Stationery", slug: "stationery" },
        { name: "Fashion", slug: "fashion" },
      ],
    });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}
