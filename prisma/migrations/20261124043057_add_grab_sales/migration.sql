-- DropIndex
DROP INDEX "PurchasingProduct_inventoryArea_categoryId_subCategoryId_idx";

-- DropIndex
DROP INDEX "PurchasingSubCategory_inventoryArea_categoryId_name_idx";

-- DropIndex
DROP INDEX "SssReport_createdBy_idx";

-- CreateTable
CREATE TABLE "GrabSale" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "numberOfOrders" INTEGER NOT NULL,
    "orderValue" DECIMAL(12,2) NOT NULL,
    "commission" DECIMAL(12,2) NOT NULL,
    "merchantPromo" DECIMAL(12,2) NOT NULL,
    "earnings" DECIMAL(12,2) NOT NULL,
    "adjustments" DECIMAL(12,2) NOT NULL,
    "totalEarnings" DECIMAL(12,2) NOT NULL,
    "branch" TEXT,
    "applicableMonth" INTEGER NOT NULL,
    "applicableYear" INTEGER NOT NULL,
    "createdBy" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrabSale_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GrabSale_applicableYear_applicableMonth_idx" ON "GrabSale"("applicableYear", "applicableMonth");

-- CreateIndex
CREATE INDEX "GrabSale_branch_idx" ON "GrabSale"("branch");

-- CreateIndex
CREATE INDEX "GrabSale_date_idx" ON "GrabSale"("date");

-- AddForeignKey
ALTER TABLE "GrabSale" ADD CONSTRAINT "GrabSale_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "ImportedSssLoanReport_sourceEmployerId_applicableYear_applicabl" RENAME TO "ImportedSssLoanReport_sourceEmployerId_applicableYear_appli_idx";
