-- Each product can have its own badges box, or hide it. Empty = use the common badges.
ALTER TABLE "Product" ADD COLUMN "trustBadges" JSONB;
