CREATE TABLE "PurchasingDeliveryDefaults" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "defaultDriverEmployeeId" INTEGER,
    "motorcycleDriverName" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchasingDeliveryDefaults_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PurchasingDeliveryDefaults_defaultDriverEmployeeId_key"
ON "PurchasingDeliveryDefaults"("defaultDriverEmployeeId");

ALTER TABLE "PurchasingDeliveryDefaults"
ADD CONSTRAINT "PurchasingDeliveryDefaults_defaultDriverEmployeeId_fkey"
FOREIGN KEY ("defaultDriverEmployeeId") REFERENCES "employee"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
