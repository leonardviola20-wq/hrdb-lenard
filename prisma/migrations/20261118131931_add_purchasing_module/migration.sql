CREATE TYPE "PurchasingDeliveryMethod" AS ENUM ('IN_HOUSE_FLEET', 'THIRD_PARTY_COURIER', 'BRANCH_PICKUP', 'DIRECT_SUPPLIER');
CREATE TYPE "PurchasingDeliveryStatus" AS ENUM ('PENDING', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');

CREATE TABLE "PurchasingCategory" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PurchasingSubCategory" (
    "id" SERIAL NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingSubCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PurchasingProduct" (
    "id" SERIAL NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "categoryId" INTEGER NOT NULL,
    "subCategoryId" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "reorderLevel" INTEGER NOT NULL DEFAULT 0,
    "unitCost" DECIMAL(12,2),
    "branch" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingProduct_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PurchasingStock" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "branch" TEXT NOT NULL,
    "onHand" INTEGER NOT NULL DEFAULT 0,
    "reserved" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingStock_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PurchasingDelivery" (
    "id" SERIAL NOT NULL,
    "destinationBranch" TEXT NOT NULL,
    "deliveryMethod" "PurchasingDeliveryMethod" NOT NULL,
    "courierDetails" TEXT,
    "scheduledDate" DATE NOT NULL,
    "status" "PurchasingDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingDelivery_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PurchasingDeliveryItem" (
    "id" SERIAL NOT NULL,
    "deliveryId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    "sourceBranch" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    CONSTRAINT "PurchasingDeliveryItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PurchasingCategory_name_key" ON "PurchasingCategory"("name");
CREATE INDEX "PurchasingCategory_active_name_idx" ON "PurchasingCategory"("active", "name");
CREATE UNIQUE INDEX "PurchasingSubCategory_categoryId_name_key" ON "PurchasingSubCategory"("categoryId", "name");
CREATE INDEX "PurchasingSubCategory_categoryId_active_name_idx" ON "PurchasingSubCategory"("categoryId", "active", "name");
CREATE UNIQUE INDEX "PurchasingProduct_sku_key" ON "PurchasingProduct"("sku");
CREATE INDEX "PurchasingProduct_categoryId_subCategoryId_idx" ON "PurchasingProduct"("categoryId", "subCategoryId");
CREATE INDEX "PurchasingProduct_branch_name_idx" ON "PurchasingProduct"("branch", "name");
CREATE UNIQUE INDEX "PurchasingStock_productId_branch_key" ON "PurchasingStock"("productId", "branch");
CREATE INDEX "PurchasingStock_branch_idx" ON "PurchasingStock"("branch");
CREATE INDEX "PurchasingDelivery_status_scheduledDate_idx" ON "PurchasingDelivery"("status", "scheduledDate");
CREATE INDEX "PurchasingDelivery_destinationBranch_status_idx" ON "PurchasingDelivery"("destinationBranch", "status");
CREATE UNIQUE INDEX "PurchasingDeliveryItem_deliveryId_productId_sourceBranch_key" ON "PurchasingDeliveryItem"("deliveryId", "productId", "sourceBranch");
CREATE INDEX "PurchasingDeliveryItem_productId_idx" ON "PurchasingDeliveryItem"("productId");

ALTER TABLE "PurchasingSubCategory" ADD CONSTRAINT "PurchasingSubCategory_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "PurchasingCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchasingProduct" ADD CONSTRAINT "PurchasingProduct_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "PurchasingCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchasingProduct" ADD CONSTRAINT "PurchasingProduct_subCategoryId_fkey"
FOREIGN KEY ("subCategoryId") REFERENCES "PurchasingSubCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchasingStock" ADD CONSTRAINT "PurchasingStock_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "PurchasingProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchasingDeliveryItem" ADD CONSTRAINT "PurchasingDeliveryItem_deliveryId_fkey"
FOREIGN KEY ("deliveryId") REFERENCES "PurchasingDelivery"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchasingDeliveryItem" ADD CONSTRAINT "PurchasingDeliveryItem_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "PurchasingProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PurchasingStock" ADD CONSTRAINT "PurchasingStock_nonnegative" CHECK ("onHand" >= 0 AND "reserved" >= 0);
ALTER TABLE "PurchasingDeliveryItem" ADD CONSTRAINT "PurchasingDeliveryItem_quantity_positive" CHECK ("quantity" > 0);
