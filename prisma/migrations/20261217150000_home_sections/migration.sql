-- Homepage sections made in the admin
CREATE TABLE "HomeSection" (
    "id" TEXT NOT NULL,
    "eyebrow" TEXT NOT NULL DEFAULT '',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'PRODUCTS',
    "categoryId" TEXT,
    "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "maxPrice" INTEGER,
    "limit" INTEGER NOT NULL DEFAULT 8,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomeSection_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "HomeSection_visible_sortOrder_idx" ON "HomeSection"("visible", "sortOrder");

ALTER TABLE "HomeSection" ADD CONSTRAINT "HomeSection_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;
