-- Orders checked and confirmed by the shop
ALTER TABLE "Order" ADD COLUMN "verifiedAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "verifiedBy" TEXT;

-- Orders already paid or delivered were confirmed by the shop, so count them as verified
UPDATE "Order" SET "verifiedAt" = COALESCE("paymentReceivedAt", "deliveredAt", "createdAt"), "verifiedBy" = 'Paid or delivered'
WHERE ("paymentStatus" = 'PAID' OR "deliveredAt" IS NOT NULL OR "status" IN ('SHIPPED', 'DELIVERED')) AND "status" <> 'CANCELLED';
