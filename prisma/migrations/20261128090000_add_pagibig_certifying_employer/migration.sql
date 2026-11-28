-- Adds the certifying employer printed on PAG-IBIG loan records.
-- The column already exists in the local database (added out-of-band via `prisma db push`),
-- so this migration is written idempotently to bring migration history in line without
-- dropping the data that is already stored in it.
ALTER TABLE "PagibigEmployeeLoan" ADD COLUMN IF NOT EXISTS "certifyingEmployer" TEXT;
