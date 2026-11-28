-- Add optional employer ownership to Grab Sales entries while preserving existing rows.
ALTER TABLE "GrabSale" ADD COLUMN "employerId" INTEGER;

CREATE INDEX "GrabSale_employerId_idx" ON "GrabSale"("employerId");

ALTER TABLE "GrabSale"
ADD CONSTRAINT "GrabSale_employerId_fkey"
FOREIGN KEY ("employerId") REFERENCES "employer"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
