---
title: Payments refactor — move components, fix bugs, remove dead files
lane: in-progress
created: 2026-12-22T00:00:00.000Z
updated: 2026-12-22T00:00:00.000Z
description: Move all payments components under components/payments/<agency>/, remove dead files, tighten routes and fix audit bugs
---

# Iteration 1

- [x] 1. Delete dead files: `components/payments/sss/PaymentsPager.tsx`, `useSssDrafts.ts`; `components/sss/loans/{SssCurrentLoanPreviewAction,SssLoanReportGenerateDialog}.tsx`, `loanRowAdapters.ts`; `paginate()` + test case in `paymentsFilters`
  - NOTE: `SssLoanReportTable.tsx` was restored — it IS live (used by `components/loans/LoanReportList.tsx`).
- [x] 2. Move `components/sss/{contributions,loans,reports}` → `components/payments/sss/{...}` and rewrite all `@/components/sss/` imports across app/components/lib/tests
- [x] 3. Move `components/pagibig/contributions/{PagIbigReportsPage.tsx,pagibig-reports/**}` → `components/payments/pagibig/`; `components/pagibig/loans/PagIbigLoansPage.tsx` → `components/payments/pagibig/loans/` (`EmployeePagIbigLoansPage.tsx` stays in `components/pagibig/loans/`)
- [x] 4. Move `components/philhealth/contributions/{PhilHealthReportsPage.tsx,philhealth-reports/**}` → `components/payments/philhealth/`
- [x] 5. Move `useDismissableMenu` to `hooks/useDismissableMenu.ts` (SSS + PhilHealth use it)
- [x] 6. Move `components/contribution-provider/**` → `components/payments/contributions/` and update imports
- [x] 7. Routes: `/payments/sss/new`, `/payments/sss/loans/new`, `/payments/sss/loans/list` (old `/payments/loans/*` + `/payments/contributions/all` redirect); `/payments/pagibig/payments` redirect → `?view=payments`; update `lib/payments.ts` builders + `legacyReportsRedirectTarget`
- [x] 8. `app/payments/pagibig/page.tsx` + `philhealth/page.tsx` point to moved components
- [x] 9. Fix audit bugs: admin-gate SSS Loans link; single `PaymentsEmployerTabs`/New instance; clamp `activeYear`; `PaymentsLanding` sync `employerId` prop + not-found; employer roster via `/api/employers?summary=1`; normalise agency labels (`PhilHealth`, `Pag-IBIG`); SSS paid cents compare
- [x] 10. Fix `app/payments/contributions/page.tsx` invalid employerId; Suspense fallback sizing
- [x] 11. Update `TECHNICAL.md` + `.agentkanban/memory.md`; run `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npx vitest run`
- [x] 12. DB: **not applied** — Pag-IBIG PIN reuse across months is used by existing manual reports (emp 1 Jan+Feb 2025, emp 2 Nov+Dec 2025), so a PIN-uniqueness check would reject a legitimate workflow. Left as a product decision; 30 null-`employeeId` `SssReportEntry` rows reported only (no data change).
- [x] 13. Production build verified (2026-12-22): `npm run build` ✓ Compiled successfully, 106/106 static pages, BUILD_ID `-8ZDpgARRXpJBzMe6tsr_`, 0 errors (dev server stopped for the build and restarted on :3000). Log: `.agentkanban/logs/payments-build.log`.

# Iteration 2

- [x] Duplicate React key `CONTRIBUTION:REPORT:142` on `/payments/sss`: root cause = `GET /api/reports/sss` queried both `findMany` calls without a `kind` filter (after the single-database merge the two aliases hit the same table), returning every report twice. Added `kind: "CONTRIBUTION"` / `kind: "LOAN"` to each query; added a defensive key dedupe in `useSssPaymentsData` `allRows`. Verified: employer 2 = 33 contribution + 15 loan = 48 unique keys.

# Iteration 3 — status check (2026-12-22)

- [x] 1–12 done (verified on disk; the pasted checklist was from the old file copy)
- [ ] 13. Production build — blocked while dev server holds port 3000 (`scripts/check-port-free.mjs`); stop `next dev` then `npm run build`
- [ ] 14. Decision: `/payments/contributions` (legacy `ContributionLanding` page) currently NOT redirected — kept working so `ContributionLanding`/`EmployerProviderLauncher` links and `LoansClient` callers don't break. Redirect to `/payments` or leave?
- [ ] 15. `components/payments/shared/usePaymentsEmployers.ts` is unreferenced — delete or keep as a public hook? (it now reads `/api/employers?summary=1`)

# Iteration 4 — plan: "Draft entries must reference valid unique employees or loan accounts" on Add Prev

## Root cause (confirmed)
- `app/api/reports/sss/drafts/route.ts:91-99` rejects a draft POST when ANY entry's `employeeId` is not a positive safe integer (or duplicated for CONTRIBUTION), with that exact 400.
- `useSssReportForm.addPreviousEntries` (CONTRIBUTION branch, lines 386-409) copies every entry of the previous month's saved report into the draft: `map((entry) => ({ employeeId: entry.employeeId, ... }))`.
- `SssReportEntry.employeeId` is **nullable** (`onDelete: SetNull`); the DB has 30 such entries across reports 12, 15, 16, 17, 33, 46, 49, 50, 59, 61, 63, 66, 76, 77, 79, 82, 85, 86, 88, 92, 93, 95, 100, 101, 102, 103, 105, 107 (former employees → `employeeId: null`). The web client types it as `number`, so `null` passes unnoticed; `Number(null)` is `0` → server rejects. Same happens for a report containing a soft-deleted employee.
- Once the bad row is in `entries` state, **autosave** (`persistReportDraft` → same POST) keeps failing, so the error pops up right after pressing Add Prev.

## Options
- **A (recommended) — skip + report.** In `addPreviousEntries`, only copy entries with a valid `employeeId > 0` (dedupe by `employeeId`), collect the skipped ones (name + code), and show a notice: "Added N employees from <Month Year>. Skipped M former employees no longer in the employee list: <names>." Nothing else changes; drafts stay valid.
- B — keep the row but send a placeholder/0 (would need nullable employeeId in the API + UI) — not worth it: a deleted employee cannot be paid into a new report anyway.
- Also guard the same path for LOAN (`loanEntryFromLoan` already requires `employeeId !== null` in the filter, so LOAN is OK — verify).

## Files to change (Option A)
1. `components/payments/sss/reports/shared/types.ts` — `Report["entries"]`/`SavedEntry` `employeeId: number | null` (matches API + DB). Check every consumer compiles (updateEntry/removeEntry keyed by employeeId, ListPaymentDialog etc.).
2. `components/payments/sss/reports/hooks/useSssReportForm.ts` — in `addPreviousEntries` (contribution branch): filter `entry.employeeId !== null && entry.employeeId > 0`, dedupe against `alreadySelected`; track skipped names; append notice text. Also make sure the previous-report picker doesn't pick a report whose entries are all invalid (then the "No report" message path).
3. Unit test in `useSssReportForm.test.tsx`: previous report has one valid + one `employeeId: null` entry → Add Prev adds only the valid one and shows the skipped notice; no invalid entry reaches the draft POST.
4. Optional hardening: `POST /api/reports/sss/drafts` — keep the 400 (correct), but the client no longer sends invalid rows.
5. Check the LOAN Add Prev branch: previous-month logic uses `loadOutstandingLoans` (already filters `employeeId !== null`), and the contribution `reloadReports` branch only runs for `kind === "CONTRIBUTION"` — confirm no other copy of `entry.employeeId` from saved reports exists (grep `previousReport.entries`).

## Verify
- `npx tsc --noEmit`, `npx vitest run components/payments/sss`, `npm run test`.
- Manual: open Contribution → New → Add Prev on an employer whose previous month includes a former employee (e.g. employer 2 report 12 → EMP-00086/94); no error toast, notice lists skipped names, autosave succeeds.

## Open questions
1. OK with **skipping** former employees and showing them in the notice (Option A)? (Alternative: block Add Prev until the user confirms — more clicks.)
2. Should the same "skipped" notice also appear on the Loan tab if any loan row is dropped? (Currently LOAN already excludes null-employee loans silently.)

## Iteration 4 — implemented (Add Prev "Draft entries must reference valid unique employees or loan accounts")

- [x] `components/payments/sss/reports/shared/types.ts`: `SavedEntry.employeeId` is now `number | null` (matches DB `onDelete: SetNull`).
- [x] `useSssReportForm.addPreviousEntries` (CONTRIBUTION): copies only entries with `employeeId > 0` (deduped), and the notice now appends "Skipped N former employee(s) no longer in the employee list: <names>." — no invalid row reaches the draft POST.
- [x] `openReportEdit`: drops `employeeId: null` saved entries (deleted employees); keeps `0` (list-row adapter placeholder for the Edit dialog).
- [x] Test: `useSssReportForm.test.tsx` — previous report with valid + two deleted-employee entries → only valid one added, notice lists skipped names, all ids positive.
- [x] `npx tsc --noEmit` clean · `npm run test` 427 pass · `npx vitest run` 43 files / 236 tests pass · eslint clean on touched files.
- [ ] Still open from earlier: #13 production build (dev server holds :3000), #14 `/payments/contributions` redirect decision, #15 unused `usePaymentsEmployers` hook.

# Iteration 5 — remaining agency folders (`components/loans`, `components/pagibig`)

## What is still outside `components/payments/` (and why)
- **`components/pagibig/loans/EmployeePagIbigLoansPage.tsx`** — renders `/employees/[id]/pagibig-loans` (employee profile), NOT a payments page. Its sibling dialogs already live in `app/employees/[id]/pagibig-loans/_components/`. It is the last file in `components/pagibig/`.
- **`components/loans/`** (33 files) — the legacy `/loans/*` admin loan-report shell: `ProviderLoansClient/Dialogs/Workspace/Header` (→ `/loans/hdmf`), `LoanReportsSection` / `LoanReportList` / `LoanReportPanel*` / `LoanReportSnapshot*` (→ `/loans/reports`, `/loans/posted-reports`), `LoanTable`, `LoanActionsMenu`, `LoanToast`, `LoanDialog`, `LoanDetailsForm`, plus **dead** `LoansClient`, `LoanSummaryCards`, `LoanProviderCard(+test)`, `LoanProviderTabs`, `useRefreshOnRestore`, `LoanExposureCards` (only referenced by itself + an API route type).
  - `components/payments/sss/loans/*` imports from here: `LoanTable`, `LoanToast`, `LoanActionsMenu`, `LoanReportPanel*`, `LoanReportSnapshot*`, `useLoanReportPanel`, `loanReportSnapshotEditorTypes`, `shared/format`.
  - `app/api/reports/loan-exposure/route.ts` imports `LoanExposureCards` (live API; page usage to confirm).

## Target layout (proposed)
```
components/payments/
├── loans/                 ← moved from components/loans (shared legacy /loans/* shell,
│                            now owned by payments; buttons hit /loans/* routes)
│   ├── shared/format.ts
│   └── ... (live files only; dead files deleted — see below)
├── pagibig/
│   └── EmployeePagIbigLoansPage.tsx   ← moved from components/pagibig/loans/
└── sss/ ... (already moved)
components/pagibig/        ← deleted (empty after move)
components/loans/          ← deleted (empty after move)
```
Alternatives considered: split `loans/` per agency (`payments/sss/loans` vs `payments/pagibig/loans`) — rejected because the shell is provider-neutral (SSS + Pag-IBIG share `LoanTable`, `LoanReportsSection`, `LoanReportSnapshot*`).
EmployeePagIbigLoansPage: could go to `components/employees/` (if that folder is the home for employee-profile views) instead of `components/payments/pagibig/`; since it is reached from the Employee profile and its dialogs live in `app/employees/[id]/pagibig-loans/_components/`, moving there is arguably better — flag for decision.

## Dead files to delete (verify first)
- `components/loans/LoansClient.tsx` (no route renders it — `/loans` redirects)
- `components/loans/LoanSummaryCards.tsx` (only used by LoansClient)
- `components/loans/LoanProviderCard.tsx` + `.test.tsx` (only by LoansClient? check)
- `components/loans/LoanProviderTabs.tsx` (only by LoansClient)
- `components/loans/useRefreshOnRestore.ts` (only by LoansClient)
- `components/loans/LoanDialog.tsx` + `LoanDetailsForm.tsx` (+test) — check if any live route renders `LoanDialog`
- `components/loans/LoanExposureCards.tsx` — check whether `app/api/reports/loan-exposure/route.ts` (a route returning types?) is used by any page

## Steps
1. Confirm dead-file list with an importer grep before deleting.
2. Delete dead files.
3. Move `components/loans/**` → `components/payments/loans/**`; rewrite `@/components/loans/` imports in `app/loans/**`, `components/payments/sss/loans/**`, `app/api/reports/loan-exposure/route.ts`, tests.
4. Move `components/pagibig/loans/EmployeePagIbigLoansPage.tsx` → `components/payments/pagibig/EmployeePagIbigLoansPage.tsx` (or `components/employees/...` per decision); update `app/employees/[id]/pagibig-loans/page.tsx`.
5. Remove now-empty `components/loans`, `components/pagibig`.
6. Update `TECHNICAL.md` + `memory.md`.
7. Run `npx tsc --noEmit`, `npx vitest run`, `npm run test`, `npm run lint`.

## Decisions needed
1. `components/loans` → `components/payments/loans/` OK? (provider-neutral, shared by SSS+Pag-IBIG loan reports)
2. `EmployeePagIbigLoansPage.tsx` → `components/payments/pagibig/` or `components/employees/`?
3. OK to delete the dead `LoansClient` cluster (incl. `LoanExposureCards` if unused by pages)?

# Iteration 6 — dev server reload loop after restart (investigated, not a code bug)

- Symptom: after `npm run build` (dev server stopped) and `npm run dev` again, every page reloaded ~4×/s.
- Cause: stale `.next/dev` HMR state from the previous dev run; the dev server sent `{"type":"reloadPage","data":"HMR hash mismatch"}` on the HMR websocket each reconnect, and the client reloaded the page.
- Fix: stop dev → delete `.next/dev` (+ `.next/cache`) → `npm run dev`. Verified headlessly: 1 document request / 4s on `/dashboard`, `/payments`, `/sales-entry` (was 4/s loop).
- No source changes. Workaround note recorded in memory: after a production build, remove `.next/dev` before restarting `npm run dev`.

## Iteration 5 — implemented (2026-12-22, later)

- [x] Deleted dead loan files: `LoansClient.tsx`, `LoanSummaryCards.tsx`, `LoanProviderCard.tsx` + `.test.tsx`, `LoanProviderTabs.tsx`, `useRefreshOnRestore.ts`, `LoanExposureCards.tsx` (no live importers; `LoanExposure` type inlined in `app/api/reports/loan-exposure/route.ts`).
- [x] Moved `components/loans/**` → `components/payments/loans/**`; rewrote `@/components/loans/*` imports in `app/loans/**`, `components/payments/sss/loans/**`, `app/api/reports/loan-exposure/route.ts`, tests.
- [x] Moved `components/pagibig/loans/EmployeePagIbigLoansPage.tsx` → `components/payments/pagibig/EmployeePagIbigLoansPage.tsx`; updated `app/employees/[id]/pagibig-loans/page.tsx`.
- [x] Removed now-empty `components/loans` and `components/pagibig`.
- [x] `TECHNICAL.md` + `.agentkanban/memory.md` updated.
- [x] Verified: `npx tsc --noEmit` clean · `npm run test` pass · `npx vitest run` 42 files / 235 tests pass (one fewer file: deleted `LoanProviderCard.test.tsx`) · eslint errors only pre-existing in untouched employee pages.
- [ ] Still open from earlier: #14 `/payments/contributions` redirect decision, #15 unused `usePaymentsEmployers` hook.

# Iteration 7 — #14 and #15 closed (2026-12-22, later)

- [x] #14: `app/payments/contributions/page.tsx` is now a server redirect to `/payments` (valid `?employerId=` preserved); `/payments/contributions/{sss,pagibig,philhealth}` redirect straight to `/payments`. Deleted dead `ContributionLanding.tsx`, `EmployerProviderLauncher.tsx` + test, `ContributionPaymentSummary.tsx` + test. `components/payments/contributions/` keeps `ContributionReportsTable.tsx` + `types.ts`.
- [x] #15: deleted `components/payments/shared/usePaymentsEmployers.ts` (unreferenced).
- [x] Verified: `npx tsc --noEmit` clean · `npm run test` pass · `npx vitest run` 40 files / 229 tests pass.
- [x] `TECHNICAL.md` + `.agentkanban/memory.md` updated.
