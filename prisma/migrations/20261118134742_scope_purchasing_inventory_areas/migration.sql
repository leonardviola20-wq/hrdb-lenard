CREATE TYPE "PurchasingInventoryArea" AS ENUM ('STOCKROOM', 'COMMISSARY');

ALTER TABLE "PurchasingCategory"
  ADD COLUMN "inventoryArea" "PurchasingInventoryArea" NOT NULL DEFAULT 'STOCKROOM';
ALTER TABLE "PurchasingSubCategory"
  ADD COLUMN "inventoryArea" "PurchasingInventoryArea" NOT NULL DEFAULT 'STOCKROOM';
ALTER TABLE "PurchasingProduct"
  ADD COLUMN "inventoryArea" "PurchasingInventoryArea" NOT NULL DEFAULT 'STOCKROOM';
ALTER TABLE "PurchasingDeliveryItem"
  ADD COLUMN "sourceInventoryArea" "PurchasingInventoryArea" NOT NULL DEFAULT 'STOCKROOM';

DROP INDEX "PurchasingCategory_name_key";
CREATE UNIQUE INDEX "PurchasingCategory_inventoryArea_name_key"
  ON "PurchasingCategory"("inventoryArea", "name");
DROP INDEX "PurchasingCategory_active_name_idx";
CREATE INDEX "PurchasingCategory_inventoryArea_active_name_idx"
  ON "PurchasingCategory"("inventoryArea", "active", "name");

CREATE INDEX "PurchasingSubCategory_inventoryArea_categoryId_name_idx"
  ON "PurchasingSubCategory"("inventoryArea", "categoryId", "name");
CREATE INDEX "PurchasingProduct_inventoryArea_categoryId_subCategoryId_idx"
  ON "PurchasingProduct"("inventoryArea", "categoryId", "subCategoryId");
