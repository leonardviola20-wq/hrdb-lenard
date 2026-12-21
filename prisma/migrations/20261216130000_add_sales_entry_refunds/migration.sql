CREATE TABLE "SalesEntryRefund" (
    "id" SERIAL NOT NULL,
    "salesEntryId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "SalesEntryRefund_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SalesEntryRefund_salesEntryId_idx" ON "SalesEntryRefund"("salesEntryId");

ALTER TABLE "SalesEntryRefund" ADD CONSTRAINT "SalesEntryRefund_salesEntryId_fkey"
    FOREIGN KEY ("salesEntryId") REFERENCES "SalesEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
