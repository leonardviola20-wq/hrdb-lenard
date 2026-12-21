# Neon Migration — Deferred Plan (Parked 2026-11-28)

> **2026-12-21 update — superseded by single-database consolidation.** The three-database split is retired: the target is now **one** database, `hrdb_lenard_main`, on both local and Neon (via `DATABASE_URL`). Both were renamed to `hrdb_lenard_main` on 2026-12-21; Neon `hrdb_lenard_main` is schema-only (67 migrations, 50 tables). The `hrdb_sss_contributions` / `hrdb_sss_loans` steps below (Phase 3, the two `SSS_*_DATABASE_URL` vars) no longer apply. Local databases were dropped on request (backups in `backups/`). Remaining Neon work: load the local `hrdb_lenard_main` data into Neon `hrdb_lenard_main` and verify counts + login. See `TECHNICAL.md` → "Single database (2026-12-21)".

Status: **PAUSED**. Local database work is complete; the Neon upload has **not** started.
Everything required to resume is captured below.

---

## 1. Current environment (verified)

| Item | Value |
|---|---|
| Local server | `192.168.1.220:5432`, user `hrdb_app` |
| Active local DB | **`hrdb_main`** (renamed from `hrdb_restore` on 2026-11-28) |
| Local DB contents | 46 tables, **16,892 rows**, 61/61 migrations applied |
| Dropped this session | `hrdb_restore`, `hrdb_local` (stale, 14 tables / 36 migrations) |
| Tenant DBs (local) | `hrdb_sss_contributions` (4 tables, **0 rows**), `hrdb_sss_loans` (11 tables, **0 rows**) |
| Neon | `neondb` only — 46 tables, empty; `hrdb_sss_contributions` / `hrdb_sss_loans` **do not exist** |
| `.env` | Neon (`ep-frosty-hall-b3preazs-pooler.c-4.ap-southeast-1.aws.neon.tech/neondb`) — for Vercel only |
| `.env.local` | Local `hrdb_main` — overrides `.env` in Next.js |

### Fixed this session

- **Malformed `DATABASE_URL`**: the password contains a literal `@` (`...19`), which broke
  `new URL()` parsing (host read as `19@192.168.1.220`). Now percent-encoded as `%4019` in `.env.local`.
  Any new local connection string **must** encode `@` as `%40`.
- Added `/backups/`, `*.sql.gz`, `hrdb_*.sql` to `.gitignore` (the plain `.sql` dump had **no** protection).

### Backups (both gitignored, keep them)

| File | Notes |
|---|---|
| `backups/hrdb_restore_final.dump` | **Best current backup.** Quiesced dump, 46/46 tables, every table matching the source exactly. Restores to 16,828 rows (taken before the last `GrabSale` insert). Suitable for the Neon upload. |
| `backups/hrdb_restore_20261128.dump` | First attempt — **missing `GrabSale` id 770** (dev server was writing during dump). Do not use |
| `backups/hrdb_restore_20261128.sql` | Plain SQL copy, for readability |

> Note: no dump exists yet of `hrdb_main` itself. Take a fresh one before the upload
> (with `npm run dev` stopped):
> ```powershell
> & "C:\Program Files\PostgreSQL\01\bin\pg_dump.exe" -h 192.168.1.220 -p 5432 -U hrdb_app `
>   -d hrdb_main -Fc -Z 9 -f backups\hrdb_main_20261128.dump
> ```

> Lesson: **stop `npm run dev` before any `pg_dump`/rename.** Its pooled connections (a) block
> `CREATE DATABASE ... TEMPLATE` and (b) write rows mid-dump. Same applies to pgAdmin SQL tabs
> (superuser sessions that `hrdb_app` cannot terminate).

---

## 2. Blockers found — fix BEFORE uploading

### Blocker 1 — schema drift on `PagibigEmployeeLoan.certifyingEmployer` (CRITICAL)

| Where | Present? |
|---|---|
| Local `hrdb_main` | ✅ yes |
| Neon `neondb` | ❌ **no** |
| `prisma/schema.prisma` | ❌ **no** (`model PagibigEmployeeLoan`, ~line 457) |
| Any `prisma/migrations/*` | ❌ **no** |
| App code references | ✅ **21 matches** |

The column was added with `prisma db push`, bypassing migration history. Consequences:
- `pg_restore` into Neon **fails** (unknown column).
- Prisma Client has no field for it, so those 21 code paths fail at runtime.
- A fresh `migrate deploy` on any new environment reproduces the breakage.

**Fix:** add `certifyingEmployer String?` to `schema.prisma`, generate a proper migration for
**only that column**, run `tsc --noEmit` + `npm run test`, commit on a `fix/` branch.
This is a **program bug**, not just a migration concern — it is the first thing to repair.

### Blocker 2 — reporting DBs are empty and their schemas are unmanaged

- `hrdb_sss_contributions` / `hrdb_sss_loans` have **0 rows locally**.
- Their folders (`prisma/sss-reports/`, `prisma/sss-loans/`) contain **no `migrations/`** — built via `db push`.
- The actual SSS data currently sits in the **central** DB: `SssReport=148`, `SssReportEntry=1807`,
  `SssLoan=63`, `SssLoanMonitorReport=7`, `ImportedSssLoanReport=32`.
- **Open question:** should that data stay in the central DB, or be **moved** into the split
  reporting DBs? Not answered yet — do not guess.

---

## 3. Resume plan

### Phase 1 — fix schema drift (program work, do first)
1. Add `certifyingEmployer String?` to `model PagibigEmployeeLoan` in `prisma/schema.prisma`.
2. Create a migration containing only that column (use `prisma migrate diff --from-schema-datasource
   --to-schema-datamodel --script` so it does not attempt unrelated changes).
3. `npx tsc --noEmit`, `npm run test`, `eslint` on touched files.
4. Branch `fix/pagibig-certifying-employer-column`, commit, PR.

### Phase 2 — upload central DB → Neon `neondb`
5. Confirm Neon has the Phase 1 column (apply the migration there first).
6. Clear Neon's 40 lookup rows (`EmployeeCategory`) so the restore is clean.
7. `pg_restore --no-owner --no-privileges --single-transaction -d neondb backups/hrdb_main_20261128.dump`
8. **Verify:** 46 tables, 16,892 rows, and a **per-table** count comparison against local.

### Phase 3 — reporting DBs
9. `CREATE DATABASE hrdb_sss_contributions;` / `CREATE DATABASE hrdb_sss_loans;`
   on Neon using the **direct** host (the `-pooler` endpoint cannot `CREATE DATABASE`).
10. Push `prisma/sss-reports/schema.prisma` and `prisma/sss-loans/schema.prisma` to them.
11. Set `SSS_CONTRIBUTIONS_DATABASE_URL` and `SSS_LOANS_DATABASE_URL` in **Vercel** (production requires
    these explicitly; dev derives them from `DATABASE_URL` — see `lib/sssReportDatabaseUrl.ts`).

### Phase 4 — cutover
12. Update Vercel `DATABASE_URL` to the Neon **pooled** endpoint with `?sslmode=require`.
13. Verify login works (`User` table must be non-empty — it currently is locally: 4 users).

---

## 4. Reference: local row counts (for post-restore verification)

```
Attendance                       1377     PagibigEmployeeLoan                51
AttendanceImport                    6     PagibigEmployeeRecord             684
AttendancePunch                  6568     PagibigReport                      76
EmployeeBdoAccountNumber             1     PagibigReportEntry               1179
EmployeeCategory                    41     PhilHealthEmployeeRecord          121
EmployeeRequirement               1566     PhilHealthPayment                  64
GrabSale                           769     PhilHealthReport                   68
ImportedSssLoanReport               32     PhilHealthReportEntry            1179
ImportedSssLoanReportEntry         238     PurchasingCategory                 11
Loan                                43     PurchasingDeliveryDefaults          1
LoanMonitorReport                    7     PurchasingDeliveryNumberCounter     2
LoanMonitorReportEntry              47     PurchasingProduct                 153
OfficeContact                       57     PurchasingStock                   154
SssLoan                             63     PurchasingSubCategory              34
SssReport                          148     Task                               54
SssReportEntry                    1807     TaskPrerequisiteItem               61
User                                 4     TaskReschedule                     35
employee                           118     employer                            9
_prisma_migrations                  64
                                          TOTAL 16892 rows / 46 tables
```

---

## 5. Gotchas learned this session

- PostgreSQL has **no `ALTER DATABASE ... RENAME`**. "Renaming" = dump → create → restore → verify → drop.
- `CREATE DATABASE ... TEMPLATE x` **fails** if any session is connected to `x`.
- `hrdb_app` is **not** a superuser; it cannot terminate superuser sessions (pgAdmin).
- The Prisma **CLI** reads `.env` (Neon). The **app** reads `.env.local` first (local). Verify which
  database you are talking to with `SELECT current_database()`.
- Do not run `prisma generate` while `next dev` is running — the engine DLL is locked (`EPERM`).
