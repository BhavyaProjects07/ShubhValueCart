import prisma from "@/lib/prisma";
import { catalogAccess } from "@/lib/catalogAccess";
import { slug } from "@/lib/catalog/categories";
import { removeStoreImage, saveWithImages, storeError, StoreInputError } from "@/lib/storeImages";

export async function GET() {
  try {
    const { admin, storeId } = await catalogAccess();
    const rows = await prisma.categoryConfig.findMany({ orderBy: [{ order: "asc" }, { name: "asc" }] });
    return Response.json({ categories: rows.map(({ imageFileId, storeId: owner, ...category }) => ({
      ...category, canManage: admin || owner === storeId,
    })) });
  } catch (error) {
    return storeError(error);
  }
}

async function editableCategory(id, { admin, storeId }) {
  const category = await prisma.categoryConfig.findFirst({ where: { id, ...(admin ? {} : { storeId }) } });
  if (!category) throw new StoreInputError("Category unavailable for editing.", 404);
  return category;
}

async function save(request, editing) {
  try {
    const access = await catalogAccess();
    const form = await request.formData();
    const id = form.get("id");
    if (editing && !id) throw new StoreInputError("Choose a category.");
    const current = editing ? await editableCategory(id, access) : null;
    const name = form.get("name")?.trim();
    if (!name || !slug(name)) throw new StoreInputError("Enter a category name.");
    const order = Number(form.get("order") || 0);
    if (!Number.isSafeInteger(order)) throw new StoreInputError("Enter a whole number for the display order.");
    const data = {
      name, order,
      bgColor: form.get("bgColor") || "#f0fdf4",
      parentSection: form.get("parentSection") || "Grocery & Kitchen",
    };
    const file = form.get("file");
    const image = form.get("image")?.trim();
    if (!file && image && !/^(https?:\/\/|\/(?!\/))/i.test(image))
      throw new StoreInputError("Enter an image URL or select an image file.");
    const category = await saveWithImages(async upload => {
      if (file) {
        const asset = await upload(file, "categories", 500);
        data.image = asset.url;
        data.imageFileId = asset.fileId;
      } else if (form.has("image") && image !== current?.image) {
        data.image = image;
        data.imageFileId = null;
      }
      if (current) return prisma.categoryConfig.update({
        where: { id, updatedAt: current.updatedAt }, data,
      });
      return prisma.categoryConfig.create({
        data: { ...data, slug: slug(name), storeId: access.admin ? null : access.storeId },
      });
    });
    if (current?.imageFileId && category.imageFileId !== current.imageFileId)
      await removeStoreImage(current.imageFileId);
    return Response.json({ success: true }, { status: current ? 200 : 201 });
  } catch (error) {
    return storeError(error);
  }
}

export function POST(request) { return save(request, false); }
export function PUT(request) { return save(request, true); }

export async function DELETE(request) {
  try {
    const access = await catalogAccess();
    const id = new URL(request.url).searchParams.get("id");
    if (!id) throw new StoreInputError("Choose a category.");
    const category = await editableCategory(id, access);
    await prisma.categoryConfig.delete({ where: { id, updatedAt: category.updatedAt } });
    await removeStoreImage(category.imageFileId);
    return Response.json({ success: true });
  } catch (error) {
    return storeError(error);
  }
}
