ALTER TABLE "PurchasingCategory"
  ADD COLUMN "categoryNumber" SERIAL NOT NULL;

CREATE UNIQUE INDEX "PurchasingCategory_categoryNumber_key"
  ON "PurchasingCategory"("categoryNumber");
