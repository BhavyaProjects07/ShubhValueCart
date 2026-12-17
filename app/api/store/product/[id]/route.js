import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { dashboardStore } from "@/lib/dashboardStore";
import { saveWithImages, storeError, StoreInputError } from "@/lib/storeImages";

export async function GET(req, context) {
  try {
    const { id } = await context.params; // ✅ FIX

    const { storeId, status } = await dashboardStore();
    if (!storeId) return Response.json({ error: "Store access required." }, { status });

    const product = await prisma.product.findFirst({
      where: { id, storeId },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });

  } catch (error) {
    return storeError(error);
  }
}



// ✅ UPDATE single product


export async function PUT(req, context) {
  try {
    const { id } = await context.params; // 🔥 FIX HERE

    const { storeId, status } = await dashboardStore();
    if (!storeId) return Response.json({ error: "Store access required." }, { status });

    const formData = await req.formData();

    const hasSizes = formData.get("hasSizes") === "true";
    const sizesRaw = formData.get("sizes");

    let sizes = null;
    if (hasSizes && sizesRaw) {
      sizes = JSON.parse(sizesRaw);
    }

    const name = formData.get("name");
    const description = formData.get("description");
    const price = Number(formData.get("price"));
    const mrp = Number(formData.get("mrp"));
    const category = formData.get("category");
    const images = formData.getAll("images");

    if (!name || !description || !Number.isFinite(price) || !Number.isFinite(mrp) || !category) {
      return NextResponse.json(
        { error: "Missing product info" },
        { status: 400 }
      );
    }

    const existingProduct = await prisma.product.findFirst({
      where: { id, storeId },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: "Product not found or unauthorized" },
        { status: 404 }
      );
    }

    await saveWithImages(async upload => {
      const urls = [];
      for (const image of images) {
        if (typeof image === "string") {
          if (!existingProduct.images.includes(image))
            throw new StoreInputError("A selected photo changed. Reload the product.", 409);
          urls.push(image);
        } else {
          urls.push((await upload(image, "products", 800)).url);
        }
      }
      const clearImages = formData.get("replaceImages") === "true" && !urls.length;
      await prisma.product.update({
        where: { id, storeId, updatedAt: existingProduct.updatedAt },
        data: {
          name, description, price, mrp, category, hasSizes, sizes,
          ...(urls.length || clearImages ? { images: clearImages ? ["/placeholder.svg"] : urls } : {}),
        },
      });
    });

    return NextResponse.json({ message: "Product updated successfully" });

  } catch (error) {
    return storeError(error);
  }
}
