CREATE TABLE "PurchasingDeliveryNumberCounter" (
    "deliveryDate" DATE NOT NULL,
    "lastNumber" INTEGER NOT NULL,
    CONSTRAINT "PurchasingDeliveryNumberCounter_pkey" PRIMARY KEY ("deliveryDate")
);

ALTER TABLE "PurchasingDelivery" ADD COLUMN "deliveryNumber" TEXT;

WITH localized_dates AS (
    SELECT
        "id",
        (("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Manila')::date AS "deliveryDate"
    FROM "PurchasingDelivery"
),
numbered_deliveries AS (
    SELECT
        "id",
        "deliveryDate",
        ROW_NUMBER() OVER (PARTITION BY "deliveryDate" ORDER BY "createdAt", "id") AS "sequence"
    FROM localized_dates
    JOIN "PurchasingDelivery" USING ("id")
)
UPDATE "PurchasingDelivery" AS delivery
SET "deliveryNumber" =
    TO_CHAR(numbered."deliveryDate", 'MMDDYY') || '-' ||
    CASE
        WHEN numbered."sequence" < 10 THEN '0' || numbered."sequence"::text
        ELSE numbered."sequence"::text
    END
FROM numbered_deliveries AS numbered
WHERE delivery."id" = numbered."id";

WITH localized_dates AS (
    SELECT
        "id",
        (("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Manila')::date AS "deliveryDate"
    FROM "PurchasingDelivery"
),
numbered_deliveries AS (
    SELECT
        "deliveryDate",
        ROW_NUMBER() OVER (PARTITION BY localized_dates."deliveryDate" ORDER BY delivery."createdAt", delivery."id") AS "sequence"
    FROM localized_dates
    JOIN "PurchasingDelivery" AS delivery USING ("id")
)
INSERT INTO "PurchasingDeliveryNumberCounter" ("deliveryDate", "lastNumber")
SELECT "deliveryDate", MAX("sequence")::integer
FROM numbered_deliveries
GROUP BY "deliveryDate";

ALTER TABLE "PurchasingDelivery" ALTER COLUMN "deliveryNumber" SET NOT NULL;
CREATE UNIQUE INDEX "PurchasingDelivery_deliveryNumber_key" ON "PurchasingDelivery"("deliveryNumber");
