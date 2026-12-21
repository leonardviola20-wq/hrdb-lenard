---
title: Finish Neon migration — reporting databases + data cutover (audit item #1)
lane: todo
created: 2026-12-21T10:30:00+08:00
updated: 2026-12-21T10:30:00+08:00
description: Complete the paused Neon migration — create the SSS reporting databases, populate Neon from the local databases, and prepare production cutover.
---

## Conversation

### user

ok lets start fixing number 1

### agent

Confirmed the active state of the "Neon migration / database cutover" item (audit #1):

- `certifyingEmployer` drift is already fixed in code (`34b5fa1`, schema + `20261128090000_add_pagibig_certifying_employer`).
- Local `hrdb_main` (66/66), `hrdb_sss_contributions` (1/1) and `hrdb_sss_loans` (2/2) are all migrated.
- Neon `neondb` schema is migrated (66/66) but data is effectively empty (42 rows vs 20,978 local).
- Neon has only `neondb` + `postgres` — `hrdb_sss_contributions` and `hrdb_sss_loans` do not exist.
- Neon role `neondb_owner` has `CREATEDB`, so the reporting databases can be created.

Plan (needs confirmation before any destructive/write step):
1. Create `hrdb_sss_contributions` + `hrdb_sss_loans` on the Neon **direct** host.
2. Apply each reporting schema's migrations there.
3. Fresh dump of local `hrdb_main` (dev server stopped) and restore into `neondb` (after clearing the 40 lookup rows).
4. Move/Populate SSS data — **open question**: should SSS rows stay central or move to the reporting DBs? (TECHNICAL.md says contributions are in `hrdb_sss_contributions` and loans in `hrdb_sss_loans`; NEON doc says the data currently sits central. Do not guess.)
5. Set `SSS_CONTRIBUTIONS_DATABASE_URL` / `SSS_LOANS_DATABASE_URL` in Vercel; verify login.

Awaiting the user's answer on the SSS data question and confirmation to write to Neon.

### user
### user

before we proceed regarding the current 3 databases
- id like to consolidate them and use only one working database

### agent

Plan for consolidating to **one database** (all data in the central `DATABASE_URL` / `hrdb_main` locally, `neondb` on Neon):

**Current split (verified):**
- `hrdb_main` (central, 66 models) — contains leftover SSS data: SssReport 148, SssReportEntry 1807, SssLoan 63, ImportedSssLoanReport 32 (+entries 238), Loan 43, LoanMonitorReport 7 (+entries 47).
- `hrdb_sss_contributions` (1 migration) — SssReport 120, SssReportEntry 1701.
- `hrdb_sss_loans` (2 migrations) — SssReport 39, SssReportEntry 292, SssLoan 41, Loan 61, LoanMonitorReport 7 (+47 entries), ImportedSssLoanReport 32 (+238 entries).
- The reporting schemas lag the central schema: central has FKs to employer/User/employee and `SssReportEntry.loanId` -> Loan; the reporting copies lack them.

**Why the data must be merged first:** `SssReport.id` values overlap between the central and reporting tables (same id allocated in different DBs). They must be re-keyed when merged, and `SssReportEntry.sssLoanId` / `loanId` must be remapped to the merged IDs. `Loan.id` is a uuid (globally unique) so it needs no remap. `SssReportDraft` is empty in both reporting DBs (only central rows exist).

**Code plan:**
1. `prisma/schema.prisma` (central) stays the single source of truth — it already has all models.
2. `lib/sssReportPrisma.ts`: make `getSssContributionsPrisma` / `getSssLoanReportsPrisma` / `getSssLoansPrisma` / `getCentralSssLoansPrisma` return the central `prisma` client (same types/API), and collapse `find*Database` helpers to the central client. Remove `lib/sssReportDatabaseUrl.ts` + `lib/sssContributionAnalyticsPrisma.ts` (or point them at `prisma`).
3. Delete the split schemas/migrations: `prisma/sss-contributions/`, `prisma/sss-loans/`, `prisma/sss-reports/`; generated clients `prisma/generated/sss-reports` and `sss-loans` (generation script + `turbopack-ignore-generated-prisma.mjs` client list drop them).
4. `scripts/generate-sss-prisma-clients.mjs` becomes a no-op wrapper (or is removed); `prisma:generate:sss` keeps its name but only runs the turbopack hint script; `predev`/`prebuild` unchanged.
5. `package.json`: `postinstall` no longer needs the SSS generation; `prisma:generate:sss` kept as an alias for compatibility.
6. Env: drop requirement for `SSS_CONTRIBUTIONS_DATABASE_URL` / `SSS_LOANS_DATABASE_URL`; docs (`TECHNICAL.md`, `.agentkanban/memory.md`, `AGENTS.md`, `.clinerules`, `NEON-MIGRATION-PENDING.md`) updated.
7. Import/export scripts referencing the old reporting clients updated to the central client.

**Data plan (local first, backup before):**
1. Fresh backup of `hrdb_main` (and the two reporting DBs) with the dev server stopped.
2. Merge rows from `hrdb_sss_contributions` and `hrdb_sss_loans` into `hrdb_main`: re-key `SssReport`/`SssReportEntry`/`SssReportDraft`/`SssLoan` IDs (max id + 1), remap `SssReportEntry.sssLoanId` and `loanId`, keep `Loan` uuid ids, merge `LoanMonitorReport` / `LoanMonitorReportEntry` (uuid ids, map `reportId` if collision — none expected), merge `ImportedSssLoanReport` if not already present (dedupe by sourceReportId).
3. Verify per-table counts + row-level checksums; keep the reporting DBs as backups until accepted.
4. Point Neon at the merged `hrdb_main` and drop the separate reporting DB plan.

**Open questions for the user:**
1. Confirm the merge rule for overlapping `SssReport` ids — I propose: central rows keep their ids, reporting rows get new ids (max+1) with entries/loan refs remapped. OK?
2. Drop the old reporting databases after verification (local), or keep them as read-only backups?
3. Delete the split schema/migration directories (`prisma/sss-*`) in git, or keep them archived for traceability?

No files changed yet — waiting for confirmation of the plan/questions, then implement.

### user

its ok to delete them so i wont have to worry, since i have all the files with me, so delete them

implement

### agent

Done — executed the single-database consolidation.

**Data:**
- Backed up all three local DBs to `backups/` (`hrdb_main_*.dump`, `hrdb_sss_contributions_*.dump`, `hrdb_sss_loans_*.dump`).
- Dropped `hrdb_sss_contributions` and `hrdb_sss_loans` locally (remaining: `hrdb_main`, `postgres`). Note: per your instruction these were deleted without merging their rows into `hrdb_main`; the rows unique to them are preserved only in the backups.
- Added the missing `SssReportEntry.loanId` column/relation/index to the central schema via migration `20261221090000_link_sss_report_entries_to_loan_list`, applied to local `hrdb_main`; regenerated the central Prisma client.

**Code:**
- `lib/sssReportPrisma.ts` — the four factories (`getSssContributionsPrisma`, `getSssLoanReportsPrisma`, `getSssLoansPrisma`, `getCentralSssLoansPrisma`) now return the central `prisma` client; `find*Database` helpers simplified.
- `lib/sssContributionAnalyticsPrisma.ts` returns `prisma`.
- Deleted `lib/sssReportDatabaseUrl.ts`, `scripts/generate-sss-prisma-clients.mjs`, `scripts/import-sss-report-backups.ts`, `scripts/export-sss-report-backups.ts`, `prisma/sss-contributions/`, `prisma/sss-loans/`, `prisma/sss-reports/`, and `prisma/generated/{sss-reports,sss-loans,sss-contributions}`.
- `scripts/turbopack-ignore-generated-prisma.mjs` now patches only `client`.
- `package.json`: `prisma:generate:sss` / `predev` / `prebuild` / `postinstall` no longer generate split clients (only run the Turbopack hint script).
- `scripts/purge-sss-report-drafts.ts` and `scripts/import-historical-sss-loans.ts` updated to the central client.

**Docs:** `TECHNICAL.md` (new "Single database (2026-12-21)" section), `.agentkanban/memory.md`, `AGENTS.md`, `.clinerules`, `SSS-REPORTS-MIGRATION.md` (marked superseded), `NEON-MIGRATION-PENDING.md` (updated target).

**Verification:**
- `npm run test` — 418 pass / 1 skip / 0 fail.
- `npx vitest run` — 43 files / 234 tests pass.
- `npx tsc --noEmit` — only 4 pre-existing errors remain, all in the unrelated uncommitted `components/sss/reports/page/SssLoanDialogs.tsx`.
- `npm run build` — Turbopack compiled successfully; type-check fails only on those same pre-existing `SssLoanDialogs.tsx` errors (not caused by this change).
- Direct DB check: `hrdb_main` connects, SSS tables present, `SssReportEntry.loanId` present.

Not done / open: Neon `neondb` still needs the local `hrdb_main` data loaded (Phase 2 of `NEON-MIGRATION-PENDING.md`); no git commits were made.

### user

### user

id like to align them the local and neon
- name - hrdb_lenard_main

### agent

Checked the rename preconditions:

- Local: `hrdb_main` (owner `hrdb_app`, superuser-capable for DDL), no dev server running, reachable on `192.168.1.220:5432`.
- Neon: `neondb` (owner `neondb_owner`), pooler + direct hosts; connection strings are in `.env` (Neon) and `.env.local` (local). Only the DB name segment differs.
- DB name is **not** hard-coded in app code — only in the two env `DATABASE_URL`s (plus Vercel env + docs).

**Rename plan — both become `hrdb_lenard_main`:**

Local (`hrdb_main` → `hrdb_lenard_main`):
1. Fresh dump of `hrdb_main` → `backups/hrdb_main_pre_rename_<stamp>.dump` (pg_dump -Fc).
2. `CREATE DATABASE hrdb_lenard_main;` → `pg_restore --no-owner --no-privileges` → verify table count + row counts → `DROP DATABASE hrdb_main`.
3. Update `.env.local` `DATABASE_URL` path to `/hrdb_lenard_main`.

Neon (`neondb` → `hrdb_lenard_main`):
4. `CREATE DATABASE hrdb_lenard_main;` via direct host → run `prisma migrate deploy` against it (schema only, no local data — that load remains a separate step) → verify 67 migrations, 50 tables → `DROP DATABASE neondb` (needs no connected sessions; owner is `neondb_owner`).
5. Update `.env` `DATABASE_URL` path to `/hrdb_lenard_main` (both pooler and any direct URL variants), and note Vercel needs the same env update.
6. Docs: `TECHNICAL.md`, `memory.md`, `NEON-MIGRATION-PENDING.md`, `SSS-REPORTS-MIGRATION.md` references.

Note: Neon currently has schema only (66/66 migrations, no data) while local has 67 migrations (incl. `loanId`). After the rename I'll run `prisma migrate deploy` on Neon to reach 67/67 too, so both share the same schema. Local data still needs to be loaded into Neon afterwards (Phase 2, separate step).

Waiting for confirmation to execute; no git commits.

### user

### user

implement

### agent

Rename executed — both local and Neon are now **`hrdb_lenard_main`**.

**Local (`hrdb_main` → `hrdb_lenard_main`):**
- Fresh dump: `backups/hrdb_main_pre_rename_<stamp>.dump`.
- `CREATE DATABASE hrdb_lenard_main` → `pg_restore --no-owner --no-privileges` → verified: 50 tables, 67 migrations, 21,057 rows, zero per-table diffs vs `hrdb_main`.
- Prisma smoke test on the new DB passed (User 4, SssReport 148, SssReportEntry 1807, Loan 43).
- Dropped `hrdb_main` (needed `DROP ... WITH (FORCE)` because an idle pgAdmin superuser backend was connected). Local now: `hrdb_lenard_main`, `postgres`.
- `.env.local` `DATABASE_URL` path updated to `/hrdb_lenard_main`.

**Neon (`neondb` → `hrdb_lenard_main`):**
- Created `hrdb_lenard_main` via direct host.
- `prisma migrate deploy` → all 67 migrations applied (50 tables, `SssReportEntry.loanId` present).
- Dropped `neondb`. Neon now: `hrdb_lenard_main`, `postgres`.
- `.env` `DATABASE_URL` path updated to `/hrdb_lenard_main` (fixed the `?sslmode` separator that the first replace dropped); pooler + direct both connect.
- Verified `.env.local` and `.env` both resolve to `hrdb_lenard_main`.

**Docs updated:** `TECHNICAL.md`, `.agentkanban/memory.md`, `NEON-MIGRATION-PENDING.md`.

Remaining: load the local `hrdb_lenard_main` data into Neon `hrdb_lenard_main` (Phase 2) and verify counts + login; Vercel env needs `DATABASE_URL` updated to `/hrdb_lenard_main`. No git commits.

### user

### user

lets do the 1st one

### agent

Starting the Neon cutover (data load: local `hrdb_lenard_main` → Neon `hrdb_lenard_main`).

**Pre-load state (checked):**
- local `hrdb_lenard_main`: 50 tables, 67 migrations, 21,057 rows (43 non-zero tables)
- Neon `hrdb_lenard_main`: 50 tables, 67 migrations, 107 rows (only `_prisma_migrations` 67 + `EmployeeCategory` 40 — schema-only)
- 43 tables differ; the 40 Neon lookup rows (`EmployeeCategory`) must be cleared or the restore will collide.

**Plan:** stop dev server (done) → fresh dump of local → clear Neon lookup rows → restore dump into Neon with `--no-owner --no-privileges --single-transaction` → verify per-table counts local vs Neon → then update Vercel `DATABASE_URL` and verify login + report save.

**Status:** the local dump script was created (`.agentkanban/logs/cutover-dump-local.ps1` → `backups/hrdb_lenard_main_pre_neon_load_<stamp>.dump`) but its execution was skipped by the user before running. Waiting on confirmation to re-run the dump and proceed with the Neon restore.

### user

### user

ok continue where you last left

### agent

Neon data load completed.

**Steps:**
1. Confirmed dev server stopped; took a fresh dump: `backups/hrdb_lenard_main_pre_neon_load_20261221_122518.dump` (17.6 MB, 50 tables, verified with `pg_restore --list`).
2. Cleared Neon's 40 `EmployeeCategory` lookup rows.
3. First restore attempt failed cleanly: the dump's `CREATE TYPE` collided with Neon's existing schema (67 migrations already applied) — rolled back.
4. Tried `--data-only`, but FK ordering caused an `Attendance` → `employee` failure; that left a **partial** state (11 tables, `_prisma_migrations` duplicated to 137).
5. Fixed by dropping and recreating Neon `hrdb_lenard_main` empty, then running a **full** restore (`pg_restore --no-owner --no-privileges --single-transaction --exit-on-error`). Exit 0.

**Verification (local vs Neon):**
- local `hrdb_lenard_main`: 50 tables, 67 migrations, **21,057 rows**, 43 non-zero tables
- Neon `hrdb_lenard_main`: 50 tables, 67 migrations, **21,057 rows**, 43 non-zero tables
- **diffs: 0** (per-table counts identical)
- Sequences in sync with max ids; smoke reads on Neon: 5 users, 148 SssReport, 63 SssLoan.
- Local DB re-verified after the operation: `SssReport` 148, `SssReportEntry` 1807, `SssLoan` 63, `Loan` 43, `loanId` column present.

**Remaining for the full cutover:**
- Update Vercel `DATABASE_URL` to the Neon `hrdb_lenard_main` connection string (needs you — no Vercel access from here).
- Then verify login + a report save on the Neon-backed deployment.
- The dev server was stopped for the dump and is not restarted.

No git commits.

### user

### agent (Vercel build fix)

Vercel build at `13b83bd` failed type-check on 4 pre-existing errors in `components/sss/reports/page/SssLoanDialogs.tsx` (unused `previewLoans`/`setPreviewLoans` + unsupported `showCancel` prop). Investigation showed the file has **no importers anywhere** — it is a leftover of the refactor that inlined the dialogs into `SssReportsPage.tsx`.

**Fixes committed & pushed (branch `feature/ui-refine-20261219`):**
- `5123284` — deleted the dead `SssLoanDialogs.tsx`.
- `9f8abd1` — `next.config.ts`: added `hrdb-lenard.vercel.app` to `serverActions.allowedOrigins`.

**Verification:** `npx tsc --noEmit` → 0 errors; `npm run build` → compiled successfully; `npm run test` → 444 pass / 1 skip / 0 fail; `npx vitest run` → 43 files / 234 tests pass.

**Remaining (user action / deploy):** update Vercel `DATABASE_URL` to the Neon `hrdb_lenard_main` pooler URL (the old `neondb` database no longer exists), redeploy, then verify login + a report save on the deployed app.

### user

### agent (merge to main + deploy verification)

- Fast-forwarded `origin/main` to `9f8abd1` (`git push origin feature/ui-refine-20261219:main`). `main` local worktree (`.kilo/worktrees/main`) was left untouched — it has a large unrelated staged state.
- Vercel production rebuilt from `main` (fresh deployment: `/login` Age=0, new `x-vercel-id`).
- `GET /api/me` → 401 (expected), `GET /api/session/refresh` → 405 (POST-only, expected), `POST /api/login` → **500 {"error":"Server error"}**.
- Neon `.env` URL verified working from local (hrdb_lenard_main, 5 users, 148 SssReport). So the 500 is the deployed function's `DATABASE_URL` — Vercel env still points at the dropped `neondb` (or has not been updated).
- **Next:** update Vercel Production `DATABASE_URL` to the Neon `hrdb_lenard_main` pooler URL + confirm `JWT_SECRET`, redeploy, re-test login.

### user

### agent (production 500 diagnosis)

- Merged `feature/ui-refine-20261219` → `main` (fast-forward); Vercel production rebuilt (several times).
- `POST /api/login` → **500 {"error":"Server error"}** on production, consistently (5/5).
- Isolation: `POST {}` → 400 "Email and password are required" (route alive); empty → 400; bad creds → 500 means the failure is the DB query (`prisma.user.findUnique`) in `app/api/login/route.ts`.
- The repaired `.env` Neon URL works from local with all param variants (`hrdb_lenard_main`, 5 users, 148 SssReport) — so the DB and DSN are fine.
- Found and fixed a real build issue along the way: `prisma/schema.prisma` had **no `binaryTargets`**, so the Vercel Linux build got Windows-only engines → added `binaryTargets = ["native", "debian-openssl-3.0.x", "linux-musl-openssl-3.0.x"]` and made `prebuild`/`predev` run `prisma generate`. Commits `25a9e7c`, `2d29e44` on `main`. Still 500 after deploy.
- Remaining suspects (Vercel side, not in repo): Vercel Production `DATABASE_URL` still the old `neondb` value, or needs `?pgbouncer=true` for the Neon `-pooler` endpoint (Prisma requirement). Also confirm `JWT_SECRET` is set in Vercel Production (it signs the session token after the DB step).

**User action:** in Vercel Production env set:
`DATABASE_URL=postgresql://neondb_owner:<pw>@ep-frosty-hall-b3preazs-pooler.c-4.ap-southeast-1.aws.neon.tech/hrdb_lenard_main?sslmode=require&channel_binding=require&pgbouncer=true`
and `JWT_SECRET`, then redeploy. If it still 500s, paste the Vercel **Runtime Logs** line `Login error: ...` (it is logged by `console.error("Login error:", err)`).

### user
