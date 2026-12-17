BEGIN;
ALTER TABLE "Banner" ADD COLUMN IF NOT EXISTS "imageFileId" TEXT;
ALTER TABLE "CategoryConfig" ADD COLUMN IF NOT EXISTS "imageFileId" TEXT;
ALTER TABLE "CategoryConfig" ADD COLUMN IF NOT EXISTS "storeId" TEXT REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Make the previous public defaults editable when upgrading an empty catalog.
INSERT INTO "CategoryConfig" (id, name, slug, "parentSection", "order", "updatedAt")
SELECT 'default-' || slug, name, slug, section, ordering, CURRENT_TIMESTAMP
FROM (VALUES
  ('Groceries','groceries','Grocery & Kitchen',1),
  ('Snacks & Munchies','snacks','Snacks & Drinks',2),
  ('Personal Care','personal-care','Beauty & Personal Care',3),
  ('Home Cleaning','cleaning','Household & Lifestyle',4),
  ('Baby Care','baby-care','Beauty & Personal Care',5),
  ('Kids Toys','toys','Household & Lifestyle',6),
  ('Household','household','Household & Lifestyle',7),
  ('Stationery','stationery','Household & Lifestyle',8),
  ('Fashion','fashion','Household & Lifestyle',9)
) defaults(name, slug, section, ordering)
WHERE NOT EXISTS (SELECT 1 FROM "CategoryConfig");
COMMIT;
