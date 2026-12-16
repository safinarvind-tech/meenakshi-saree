-- Search keywords for each product (Admin → Products → Google search)
ALTER TABLE "Product" ADD COLUMN "seoKeywords" TEXT NOT NULL DEFAULT '';
