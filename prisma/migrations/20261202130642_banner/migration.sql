-- CreateEnum
CREATE TYPE "BannerKind" AS ENUM ('PHOTO', 'AD');

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "kind" "BannerKind" NOT NULL DEFAULT 'PHOTO',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "buttonText" TEXT,
    "link" TEXT NOT NULL DEFAULT '/shop',
    "image" TEXT NOT NULL,
    "phoneImage" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);
