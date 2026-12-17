import prisma from "@/lib/prisma";
import { catalogAccess } from "@/lib/catalogAccess";
import { saveWithImages, removeStoreImage, storeError, StoreInputError } from "@/lib/storeImages";

export async function PUT(request, context) {
  try {
    await catalogAccess();
    const { id } = await context.params;
    const current = await prisma.banner.findUnique({ where: { id } });
    if (!current) throw new StoreInputError("Banner not found.", 404);
    const form = await request.formData();
    const file = form.get("image");
    const banner = await saveWithImages(async upload => {
      const data = {};
      for (const key of ["title", "link"]) if (form.has(key)) data[key] = form.get(key);
      if (form.has("order")) data.order = Number(form.get("order"));
      if (form.has("isActive")) data.isActive = form.get("isActive") === "true";
      if (file !== null) {
        const image = await upload(file, "banners", 1600);
        data.image = image.url;
        data.imageFileId = image.fileId;
      }
      return prisma.banner.update({ where: { id, updatedAt: current.updatedAt }, data });
    });
    if (file !== null) await removeStoreImage(current.imageFileId);
    return Response.json({ success: true, banner });
  } catch (error) {
    return storeError(error);
  }
}

export async function DELETE(request, context) {
  try {
    await catalogAccess();
    const { id } = await context.params;
    const banner = await prisma.banner.delete({ where: { id } });
    await removeStoreImage(banner.imageFileId);
    return Response.json({ success: true, message: "Banner deleted successfully." });
  } catch (error) {
    return storeError(error);
  }
}
