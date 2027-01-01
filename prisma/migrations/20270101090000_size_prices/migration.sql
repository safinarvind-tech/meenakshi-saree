-- A size can have its own price (paise). Empty = the product's selling price.
ALTER TABLE "ProductSize" ADD COLUMN "price" INTEGER;
