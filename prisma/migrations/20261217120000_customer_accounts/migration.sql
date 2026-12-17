-- Customer accounts on the website (mobile number + password)
ALTER TABLE "Customer" ADD COLUMN "passwordHash" TEXT,
ADD COLUMN "accountCreatedAt" TIMESTAMP(3),
ADD COLUMN "passwordChangedAt" TIMESTAMP(3),
ADD COLUMN "lastLoginAt" TIMESTAMP(3);

-- Orders placed while signed in (shown under My orders)
ALTER TABLE "Order" ADD COLUMN "placedSignedIn" BOOLEAN NOT NULL DEFAULT false;
