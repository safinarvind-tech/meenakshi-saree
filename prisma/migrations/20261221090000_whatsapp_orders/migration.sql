-- Orders placed on WhatsApp (paid by UPI or bank transfer, marked received by the admin)
ALTER TYPE "PaymentMethod" ADD VALUE IF NOT EXISTS 'WHATSAPP';

-- Store's UPI ID for the "Pay by UPI app" button, and a switch for Cash on Delivery
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "upiId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StoreSettings" ADD COLUMN IF NOT EXISTS "codEnabled" BOOLEAN NOT NULL DEFAULT true;
