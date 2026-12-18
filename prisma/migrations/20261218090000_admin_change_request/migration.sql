-- Admin change request, 18 Dec 2026

-- AlterEnum
ALTER TYPE "ProductStatus" ADD VALUE 'SOLD_OUT';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveredAt" TIMESTAMP(3),
ADD COLUMN     "paymentMode" TEXT,
ADD COLUMN     "paymentReceivedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "category" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "colourGroup" TEXT,
ADD COLUMN     "options" JSONB NOT NULL DEFAULT '{}',
ALTER COLUMN "lengthMetres" DROP NOT NULL,
ALTER COLUMN "lengthMetres" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "Product_colourGroup_idx" ON "Product"("colourGroup");

-- Existing sarees keep the blouse choices and add-ons every saree had before (now editable per saree)
UPDATE "Product" p SET "options" = '{"blouse":[{"id":"UNSTITCHED","label":"Unstitched blouse piece","price":0},{"id":"STITCHED","label":"Stitched to my measurements","price":120000},{"id":"DESIGNER","label":"Designer blouse","price":350000}],"addOns":[{"id":"FALL_PICO","label":"Fall & pico","price":25000},{"id":"GIFT_WRAP","label":"Gift wrap","price":15000}]}'::jsonb
WHERE p."categoryId" IS NULL
   OR p."categoryId" IN (
     SELECT c.id FROM "Category" c LEFT JOIN "Category" m ON m.id = c."parentId"
     WHERE c.slug = 'sarees' OR m.slug = 'sarees'
   );

-- Payments and deliveries already recorded keep their date
UPDATE "Order" SET "paymentReceivedAt" = "updatedAt",
  "paymentMode" = CASE WHEN "paymentMethod" = 'RAZORPAY' THEN 'Online (Razorpay)' ELSE 'Cash' END
WHERE "paymentStatus" = 'PAID';
UPDATE "Order" SET "deliveredAt" = "updatedAt" WHERE "status" = 'DELIVERED';

-- Product type on past order lines, for detailed bills
UPDATE "OrderItem" i SET "category" = CASE WHEN m.name IS NULL THEN c.name ELSE m.name || ' · ' || c.name END
FROM "Product" p
JOIN "Category" c ON c.id = p."categoryId"
LEFT JOIN "Category" m ON m.id = c."parentId"
WHERE p.id = i."productId";
