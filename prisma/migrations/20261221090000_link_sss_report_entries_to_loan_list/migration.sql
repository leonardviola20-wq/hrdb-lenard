-- Retires the split SSS reporting databases. The loan-list link column existed only
-- in the hrdb_sss_loans schema; bring it into the central schema.
ALTER TABLE "SssReportEntry" ADD COLUMN IF NOT EXISTS "loanId" TEXT;

CREATE INDEX IF NOT EXISTS "SssReportEntry_loanId_idx" ON "SssReportEntry"("loanId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'SssReportEntry_loanId_fkey'
  ) THEN
    ALTER TABLE "SssReportEntry"
      ADD CONSTRAINT "SssReportEntry_loanId_fkey"
      FOREIGN KEY ("loanId") REFERENCES "Loan"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
