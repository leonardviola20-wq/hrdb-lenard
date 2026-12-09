---
title: SSS Page Refactor — Broken Links and Loan Routine
lane: todo
created: 2026-12-08T00:00:00Z
updated: 2026-12-08T00:00:00Z
description: Refactor the SSS pages (reports/contribution and loan flows), audit every SSS link and route for broken or stale destinations, and fix the Loan report routine.
---

# Iteration 1 — Loan routine + SSS links

Loan routine (`Generate Loan Report`)
- [x] Shared panel state: single `components/loans/useLoanReportPanel.ts` (re-exported by the legacy `components/sss/loans/useSssLoanReportPanel.ts`) so `SssLoanReportPanel` and `LoanReportPanel` cannot drift.
- [x] Select-all covers every eligible loan, not just the search-filtered rows; monthly amounts always resolve to a real loan (no `undefined` values posted).
- [x] Eligibility is a pure, tested rule in `lib/loanReportSelection.ts` (+ `lib/loanReportSelection.test.ts`): selected employer + linked employee; the provider axis stays unfiltered so the dashboard "generated/posted" views still work.
- [x] Footer shows "N of M selected" and Generate blocks with a clear message when a selected monthly amount is not positive.
- [x] "Load Previous" renamed "Load Previous Report" with an explanatory title.
- [x] **Add Prev (loan) now copies the previous month's saved loan report** (loan-carry-over, month-to-month) instead of re-deriving rows from current loan records, which silently dropped or reshaped accounts.
- [x] **Add All (loan)** filters `reportTiming === "DUE"` (the first amortization month); previously it pulled every active loan, including future-start ones.

SSS links
- [x] Contribution list **Delete** no longer builds a broken URL and no longer routes to the SSS payments list (which ignores `reportAction`); it now opens `ReportDeleteDialog` in place and refreshes the list.

# Iteration 2 — Loan editor Add Entry / Cancel / pop-up order

- [x] **Add Entry in Generate Loan Report works.** The Loan editor's picker now loads the selected employer's saved loan accounts, the same reference as the Loans List (`/api/reports/sss/loans?employerId=…&forLoanEntry=true`, all statuses), with an Inactive tag per row.
- [x] Load failures are shown **inside** the picker (`pickerError`), so a failed load no longer looks like an empty list.
- [x] **Cancel returns to the loans page.** The standalone Loan editor resolves its return target from `?from=`: SSS Payments' New passes `from=sss-payments` (returns to the Loan payment list), everything else returns to the **Loans List** `/loans/sss?employerId=…` (Cancel, Back after a draft save, and the post-save redirect).
- [x] **"Loans List" renamed "View Loans List"** (SSS Payments Loan tab).
- [x] **SSS Loans pop-up: Add comes before Report**, plus a Cancel action that closes the pop-up.

Verification
- [x] `npx tsc --noEmit` clean; `npm run lint` clean on the touched files (only pre-existing warnings elsewhere); `npm run test` 340 pass / 0 fail (incl. the new `loanReportSelection` suite).
- [x] Headless (signed-in) check: `/payments/sss?employerId=2&kind=LOAN` renders the "View Loans List" button; the pop-up reads "Add | Report" with a working Cancel; `/payments/loans/new?employerId=2` Add Entry opens "LOAN ENTRY · Select loan account" listing 33 saved loans (Active + Inactive) with amounts; no console errors.

# Iteration 3 — Special characters / text encoding

- [x] Fixed every mojibake string in the SSS surface: `·` in `SssPaymentsPage` (contribution-table caption and the record count) and `ReportMetaLine`, em dash fallback in `ReportsTables`.
- [x] Replaced the `dateOnly(...) === "—"` sentinel in `SssReportsPage` and `useSssLoanManagement` with an empty-string check, so no glyph is compared.
- [x] Converted all remaining raw non-ASCII characters in `app/`, `components/`, `lib/`, `hooks/`, `types/`, `scripts/` to ASCII escape sequences (`\u2014`, `\u2013`, `\u00B7`, `\u20B1`, `\u00D7`, `\u2192`, `\u2713`, `\u2022`, `\u203A`, `\u2019`, `\u201C`, `\u201D`).
- [x] Fixed the doubled-backslash escape in `EmployeePagIbigLoansPage` that would have printed `\u20B1` as text.
- [x] Corrected the wrongly-converted peso assertions in `philHealthReportHelpers.test.ts` and `ListPaymentDialog.test.tsx` (`\u20B11,234.50`, `\u20B11,500\.00`).
- [x] Restored the damaged TECHNICAL.md lines (`A–Z`, `2×2`, `80–84px`, `“See all”`, `64×64`, `—`, `“Not set.”`, `Check each item…`, `admins see all`).
- [x] Added `scripts/check-text-encoding.mjs` (mojibake markers, raw non-ASCII in source, doubled `\u` escapes), wired into `npm test` and `npm run encoding:check`; proven to fail on injected damage.
- [x] Documented the convention in `.clinerules` and `.agentkanban/memory.md`.
- [ ] Optional: convert `.clinerules`' older damaged prose to real UTF-8 (needs explicit approval).

Verification
- [x] `npm run test`: encoding check passes; all tests pass.
- [x] `npx eslint` on every touched file: 0 errors.
- [ ] `npm run lint` at repository level still exits 1 with pre-existing problems outside this change (.kilo worktrees, generated Prisma).
