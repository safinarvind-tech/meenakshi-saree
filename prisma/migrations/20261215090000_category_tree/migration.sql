-- Main categories and sub-categories (design handoff, Dec 2026)

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "menuLabel" TEXT,
ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "showInMenu" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showOnHome" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Category_parentId_idx" ON "Category"("parentId");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The five main categories from the design. Existing slugs are left alone.
INSERT INTO "Category" ("id", "name", "slug", "sortOrder", "menuLabel")
SELECT 'cat' || substr(md5(random()::text || v.slug), 1, 22), v.name, v.slug, v.sort, v.label
FROM (VALUES
  ('Sarees', 'sarees', 0, NULL),
  ('Kurtis', 'kurtis', 1, NULL),
  ('Women''s Wear', 'womens-wear', 2, 'Women''s'),
  ('Men''s Wear', 'mens-wear', 3, 'Men''s'),
  ('Swamy Gifting Collections', 'swamy-gifting-collections', 4, NULL)
) AS v(name, slug, sort, label)
WHERE NOT EXISTS (SELECT 1 FROM "Category" c WHERE c.slug = v.slug);

-- Every other existing category (Kanchipuram, Bridal, Banarasi…) becomes a sub-category of Sarees.
UPDATE "Category"
SET "parentId" = (SELECT id FROM "Category" WHERE slug = 'sarees')
WHERE "parentId" IS NULL
  AND slug NOT IN ('sarees', 'kurtis', 'womens-wear', 'mens-wear', 'swamy-gifting-collections');
