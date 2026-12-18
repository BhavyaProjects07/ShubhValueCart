import imagekit from "@/configs/imageKit";

export class StoreInputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function storeError(error) {
  if (error instanceof StoreInputError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error.code === "P2002")
    return Response.json({ error: "That item code or category slug already exists." }, { status: 409 });
  if (error.code === "P2025" || error.code === "P2034")
    return Response.json({ error: "This record changed. Refresh and try again." }, { status: 409 });
  console.error("Store media operation failed", error.code || error.name);
  return Response.json({ error: "Could not save the change. Please try again." }, { status: 500 });
}

export async function removeStoreImage(fileId) {
  if (!fileId) return;
  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    console.error("Store image cleanup failed", fileId, error.code || error.name);
  }
}

// A failed database write must leave the previously published images available.
export async function saveWithImages(save) {
  const staged = [];
  async function upload(file, folder, width) {
    const isImageFile =
      file?.type?.startsWith("image/") ||
      (!file?.type && /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i.test(file?.name || ""));
    if (!file?.size || !isImageFile)
      throw new StoreInputError("Choose a non-empty image file.");
    const result = await imagekit.upload({
      file: Buffer.from(await file.arrayBuffer()),
      fileName: file.name,
      folder,
    });
    staged.push(result.fileId);
    if (result.fileType !== "image")
      throw new StoreInputError("The uploaded file could not be read as an image.");
    return {
      fileId: result.fileId,
      url: imagekit.url({
        path: result.filePath,
        transformation: [{ quality: "auto", format: "webp", width }],
      }),
    };
  }

  try {
    return await save(upload);
  } catch (error) {
    await Promise.all(staged.map(removeStoreImage));
    throw error;
  }
}
