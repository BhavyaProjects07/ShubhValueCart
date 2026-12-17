import { getSession } from "@/lib/auth";
import authSeller from "@/middlewares/authSeller";
import authAdmin from "@/middlewares/authAdmin";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request) {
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

    const { productId } = await request.json();

    if (!productId) {
      return NextResponse.json({ error: "Missing Product ID" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId, ...(isAdmin ? {} : { storeId: isSeller }) },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        inStock: !product.inStock,
      },
    });

    return NextResponse.json({
      message: `Stock status updated: product is now ${updated.inStock ? "In Stock" : "Out of Stock"}`,
      inStock: updated.inStock,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
