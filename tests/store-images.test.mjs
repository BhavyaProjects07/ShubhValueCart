import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFile } from "node:fs/promises";

const fixture = { db: {}, role: "seller", uploads: [], deleted: [] };
globalThis.storeMediaFixture = fixture;
const fakeModules = {
  "@/lib/prisma": "export default globalThis.storeMediaFixture.db",
  "@/lib/auth": "export async function getSession() { return globalThis.storeMediaFixture.role ? { userId: 'test-user' } : null }",
  "@/middlewares/authAdmin": "export default async () => globalThis.storeMediaFixture.role === 'admin'",
  "@/middlewares/authSeller": "export default async () => globalThis.storeMediaFixture.role === 'seller' ? 'store-a' : false",
  "@/configs/imageKit": "export default globalThis.storeMediaFixture.storage",
};
fixture.storage = {
  async upload({ folder, fileName, file }) {
    const fileId = folder + "-" + (fixture.uploads.length + 1);
    fixture.uploads.push({ fileId, folder, fileName, bytes: file.length });
    return { fileId, fileType: "image", filePath: "/" + folder + "/" + fileId + ".webp" };
  },
  url: ({ path }) => "https://example.test" + path,
  deleteFile: async id => fixture.deleted.push(id),
};
registerHooks({
  resolve(specifier, context, next) {
    if (Object.hasOwn(fakeModules, specifier))
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(fakeModules[specifier]) };
    if (specifier.startsWith("@/"))
      return { shortCircuit: true, url: new URL("../" + specifier.slice(2) + ".js", import.meta.url).href };
    return next(specifier === "next/server" ? "next/server.js" : specifier, context);
  },
});
const products = await import("../app/api/store/product/route.js");
const product = await import("../app/api/store/product/[id]/route.js");
const banners = await import("../app/api/store/banners/route.js");
const banner = await import("../app/api/store/banners/[id]/route.js");
const categories = await import("../app/api/store/categories/route.js");
const stores = await import("../app/api/store/create/route.js");
const media = await readFile(new URL("../public/categories/tea-coffee.webp", import.meta.url));
const image = () => new File([media], "tea.webp", { type: "image/webp" });
const fields = { itemCode: "0001", name: "Tea", description: "Loose tea", category: "Pantry", price: "10", mrp: "15" };
const context = { params: Promise.resolve({ id: "record" }) };
function request(fields, method = "POST") {
  const body = new FormData();
  for (const [key, values] of Object.entries(fields))
    for (const value of [].concat(values)) body.append(key, value);
  return new Request("http://localhost/test", { method, body });
}

test.beforeEach(() => {
  fixture.role = "seller";
  fixture.uploads.length = 0;
  fixture.deleted.length = 0;
  for (const key of Object.keys(fixture.db)) delete fixture.db[key];
});

test("creating a product saves each multipart photo in order against the seller's store", async () => {
  let saved;
  fixture.db.product = { findUnique: async () => null, create: async ({ data }) => { saved = data; } };
  assert.equal((await products.POST(request({ ...fields, images: [image(), image()] }))).status, 201);
  assert.equal(saved.storeId, "store-a");
  assert.equal(saved.itemCode, "0001");
  assert.equal(saved.images.length, 2);
  assert.ok(saved.images[1].endsWith("products-2.webp"));
  assert.equal(fixture.uploads[0].bytes, media.length);
});

test("updating one photo preserves the submitted existing photos and their order", async () => {
  let saved;
  fixture.db.product = {
    findFirst: async ({ where }) => { assert.equal(where.storeId, "store-a"); return { images: ["/one", "/two"] }; },
    update: async ({ data }) => { saved = data; },
  };
  assert.equal((await product.PUT(request({ ...fields, images: ["/one", image()] }, "PUT"), context)).status, 200);
  assert.equal(saved.images[0], "/one");
  assert.match(saved.images[1], /products-1/);
});

test("invalid photos roll back earlier uploads and duplicate item codes never upload", async () => {
  fixture.db.product = { findUnique: async () => null };
  const invalid = new File(["text"], "test.txt", { type: "text/plain" });
  assert.equal((await products.POST(request({ ...fields, images: [image(), invalid] }))).status, 400);
  assert.deepEqual(fixture.deleted, ["products-1"]);
  fixture.db.product.findUnique = async () => ({ id: "existing" });
  assert.equal((await products.POST(request({ ...fields, images: image() }))).status, 409);
  assert.equal(fixture.uploads.length, 1);
});

test("banner creation, replacement and deletion retire only the committed file IDs", async () => {
  let saved;
  fixture.db.banner = {
    count: async () => 0, findFirst: async () => null,
    create: async ({ data }) => saved = { ...data },
    findUnique: async () => ({ ...saved }),
    update: async ({ data }) => saved = { ...saved, ...data },
    delete: async () => saved,
  };
  fixture.db.$transaction = fn => fn(fixture.db);
  assert.equal((await banners.POST(request({ image: image(), title: "Tea" }))).status, 201);
  assert.equal((await banner.PUT(request({ image: image() }, "PUT"), context)).status, 200);
  assert.equal(saved.title, "Tea");
  assert.deepEqual(fixture.deleted, ["banners-1"]);
  assert.equal((await banner.DELETE(null, context)).status, 200);
  assert.deepEqual(fixture.deleted, ["banners-1", "banners-2"]);
});

test("failed banner replacement keeps the published image", async () => {
  fixture.db.banner = {
    findUnique: async () => ({ imageFileId: "published" }),
    update: async () => { throw Object.assign(new Error(), { code: "P2025" }); },
  };
  assert.equal((await banner.PUT(request({ image: image() }, "PUT"), context)).status, 409);
  assert.deepEqual(fixture.deleted, ["banners-1"]);
});

test("seller can add a category, replace or remove its image, and delete the option", async () => {
  let saved;
  fixture.db.categoryConfig = {
    create: async ({ data }) => saved = { ...data },
    findFirst: async ({ where }) => { assert.equal(where.storeId, "store-a"); return { ...saved }; },
    update: async ({ data }) => saved = { ...saved, ...data },
    delete: async () => { saved = null; },
  };
  const name = "Tea & Coffee";
  assert.equal((await categories.POST(request({ name, file: image() }))).status, 201);
  assert.equal(saved.slug, "tea-coffee");
  assert.equal(saved.storeId, "store-a");
  assert.equal((await categories.PUT(request({ name, id: "record", file: image() }, "PUT"))).status, 200);
  assert.equal(saved.imageFileId, "categories-2");
  assert.equal((await categories.PUT(request({ name, id: "record", image: "" }, "PUT"))).status, 200);
  assert.equal(saved.image, "");
  assert.deepEqual(fixture.deleted, ["categories-1", "categories-2"]);
  assert.equal((await categories.DELETE(new Request("http://localhost/categories?id=record"))).status, 200);
  assert.equal(saved, null);
});

test("category writes check permissions before uploading", async () => {
  fixture.role = null;
  assert.equal((await categories.POST(request({ name: "Test", file: image() }))).status, 401);
  fixture.role = "seller";
  fixture.db.categoryConfig = { findFirst: async ({ where }) => { assert.equal(where.storeId, "store-a"); return null; } };
  assert.equal((await categories.PUT(request({ name: "Test", file: image(), id: "other" }, "PUT"))).status, 404);
  assert.equal(fixture.uploads.length, 0);
});

test("store application persists an uploaded logo", async () => {
  let saved;
  fixture.db.store = { findFirst: async () => null, create: async ({ data }) => { saved = data; } };
  const data = { name: "Tea", username: "tea", description: "Store", contact: "123", email: "shop@example.test", address: "Test", image: image() };
  assert.equal((await stores.POST(request(data))).status, 201);
  assert.match(saved.logo, /logos-1.webp$/);
});

test("product edits can explicitly remove all photos or leave the gallery alone", async () => {
  let data;
  fixture.db.product = {
    findFirst: async () => ({ images: ["/previous"] }),
    update: async args => { data = args.data; },
  };
  assert.equal((await product.PUT(request(fields, "PUT"), context)).status, 200);
  assert.equal(Object.hasOwn(data, "images"), false);
  assert.equal((await product.PUT(request({ ...fields, replaceImages: "true" }, "PUT"), context)).status, 200);
  assert.deepEqual(data.images, ["/placeholder.svg"]);
});

test("removing category artwork suppresses its bundled fallback", async () => {
  const { categoryPhotoSources } = await import("../lib/catalog/categoryPhotos.js");
  assert.equal(categoryPhotoSources({ slug: "groceries", image: null }).src, "/categories/groceries.webp");
  assert.deepEqual(categoryPhotoSources({ slug: "groceries", image: "" }), { src: null, fallback: null });
});
