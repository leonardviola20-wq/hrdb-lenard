-- CreateTable
CREATE TABLE "SalesEntry" (
    "id" SERIAL NOT NULL,
    "date" DATE NOT NULL,
    "employerId" INTEGER,
    "branch" TEXT NOT NULL,
    "grossSales" DECIMAL(12,2) NOT NULL,
    "serviceCharge" DECIMAL(12,2) NOT NULL,
    "lessVat" DECIMAL(12,2) NOT NULL,
    "seniorDiscount" DECIMAL(12,2) NOT NULL,
    "pwdDiscount" DECIMAL(12,2) NOT NULL,
    "promoDiscount" DECIMAL(12,2) NOT NULL,
    "cashTender" DECIMAL(12,2) NOT NULL,
    "gcashPayment" DECIMAL(12,2) NOT NULL,
    "refund" DECIMAL(12,2) NOT NULL,
    "vatSales" DECIMAL(12,2) NOT NULL,
    "vatCollected" DECIMAL(12,2) NOT NULL,
    "vatExempt" DECIMAL(12,2) NOT NULL,
    "pax" INTEGER NOT NULL,
    "tableCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesCardType" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SalesCardType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesEntryCard" (
    "id" SERIAL NOT NULL,
    "salesEntryId" INTEGER NOT NULL,
    "cardTypeId" INTEGER NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "SalesEntryCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SalesEntry_date_employerId_branch_idx" ON "SalesEntry"("date", "employerId", "branch");

-- CreateIndex
CREATE UNIQUE INDEX "SalesCardType_normalizedName_key" ON "SalesCardType"("normalizedName");

-- CreateIndex
CREATE INDEX "SalesEntryCard_cardTypeId_idx" ON "SalesEntryCard"("cardTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "SalesEntryCard_salesEntryId_cardTypeId_key" ON "SalesEntryCard"("salesEntryId", "cardTypeId");

-- AddForeignKey
ALTER TABLE "SalesEntry" ADD CONSTRAINT "SalesEntry_employerId_fkey" FOREIGN KEY ("employerId") REFERENCES "employer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesEntryCard" ADD CONSTRAINT "SalesEntryCard_salesEntryId_fkey" FOREIGN KEY ("salesEntryId") REFERENCES "SalesEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesEntryCard" ADD CONSTRAINT "SalesEntryCard_cardTypeId_fkey" FOREIGN KEY ("cardTypeId") REFERENCES "SalesCardType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
