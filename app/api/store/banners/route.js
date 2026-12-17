import prisma from "@/lib/prisma";
import { catalogAccess } from "@/lib/catalogAccess";
import { saveWithImages, storeError, StoreInputError } from "@/lib/storeImages";

export async function GET() {
  try {
    const banners = await prisma.banner.findMany({ orderBy: { order: "desc" }, omit: { imageFileId: true } });
    return Response.json({ banners });
  } catch (error) {
    return storeError(error);
  }
}

export async function POST(request) {
  try {
    await catalogAccess();
    const form = await request.formData();
    if (await prisma.banner.count() >= 10) throw new StoreInputError("Maximum 10 banners allowed.");
    const banner = await saveWithImages(async upload => {
      const image = await upload(form.get("image"), "banners", 1600);
      return prisma.$transaction(async tx => {
        if (await tx.banner.count() >= 10) throw new StoreInputError("Maximum 10 banners allowed.");
        const last = await tx.banner.findFirst({ orderBy: { order: "desc" } });
        return tx.banner.create({ data: {
          image: image.url, imageFileId: image.fileId, title: form.get("title") || "",
          link: form.get("link") || "", order: (last?.order || 0) + 1,
        } });
      }, { isolationLevel: "Serializable" });
    });
    return Response.json({ success: true, banner }, { status: 201 });
  } catch (error) {
    return storeError(error);
  }
}
