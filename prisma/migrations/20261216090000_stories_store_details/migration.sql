-- Customer stories, editable store details, and the sub-categories from the design handoff.

-- CreateTable
CREATE TABLE "Testimonial" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quote" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "photo" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StoreSettings" (
    "id" TEXT NOT NULL DEFAULT 'store',
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "whatsapp" TEXT NOT NULL DEFAULT '',
    "instagramUrl" TEXT NOT NULL DEFAULT '',
    "facebookUrl" TEXT NOT NULL DEFAULT '',
    "youtubeUrl" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoreSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Testimonial_visible_sortOrder_idx" ON "Testimonial"("visible", "sortOrder");

-- The shop's details, from the change request of 16 Dec 2026
INSERT INTO "StoreSettings" ("id", "address", "phone", "whatsapp", "updatedAt")
VALUES (
  'store',
  'Shop No.5, 7, Ramakrishna Mutt Rd, Venkatesa Agraharam, Mylapore, Chennai, Tamil Nadu 600004',
  '9500108280',
  '9500108280',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("id") DO NOTHING;

-- Sub-categories from the design (page 05). Names that already exist are skipped, and so is
-- anything whose main category was deleted. All of them can be renamed, hidden or deleted in the admin.
INSERT INTO "Category" ("id", "name", "slug", "sortOrder", "parentId")
SELECT 'cat' || substr(md5(random()::text || v.slug), 1, 22), v.name, v.slug, v.sort, p.id
FROM (VALUES
  ('sarees', 'Silk Sarees', 'silk-sarees', 10),
  ('sarees', 'Cotton Sarees', 'cotton-sarees', 11),
  ('sarees', 'Designer Sarees', 'designer-sarees', 12),
  ('sarees', 'Fancy Sarees', 'fancy-sarees', 13),
  ('kurtis', 'Cotton Kurtis', 'cotton-kurtis', 0),
  ('kurtis', 'Designer Kurtis', 'designer-kurtis', 1),
  ('kurtis', 'Daily Wear Kurtis', 'daily-wear-kurtis', 2),
  ('kurtis', 'Party Wear Kurtis', 'party-wear-kurtis', 3),
  ('kurtis', 'Anarkali Kurtis', 'anarkali-kurtis', 4),
  ('womens-wear', 'Salwar Suits', 'salwar-suits', 0),
  ('womens-wear', 'Chudidars', 'chudidars', 1),
  ('womens-wear', 'Dress Materials', 'dress-materials', 2),
  ('womens-wear', 'Nightwear', 'nightwear', 3),
  ('mens-wear', 'Veshtis', 'veshtis', 0),
  ('mens-wear', 'Shirts', 'shirts', 1),
  ('mens-wear', 'Towels', 'towels', 2),
  ('mens-wear', 'Traditional Wear', 'traditional-wear', 3)
) AS v(parent, name, slug, sort)
JOIN "Category" p ON p.slug = v.parent AND p."parentId" IS NULL
WHERE NOT EXISTS (SELECT 1 FROM "Category" c WHERE c.slug = v.slug);
