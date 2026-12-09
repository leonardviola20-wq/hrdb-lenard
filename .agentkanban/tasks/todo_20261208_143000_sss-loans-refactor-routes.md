---
task: task_20261208_143000_sss-loans-refactor-routes.md
created: 2026-12-08T14:29:00+08:00
updated: 2026-12-08T14:29:00+08:00
---

# Iteration 1

## Route audit

- [x] Inventory every route/href used by the SSS Loans surface and confirm each file exists — done: `app/loans/{page,sss/page,hdmf/page,reports/page,posted-reports/page}`, `app/payments/{loans/new/page, pagibig/loans/page}`, APIs under `app/api/reports/sss/loans/**`; **no `/api/loans` route exists** (loans use `app/actions/loans.ts` server actions)
- [ ] Verify the SSS loan API responds (`/api/reports/sss/loans?employerId=…`, POST/PUT/DELETE `/[id]`)
- [ ] Render `/loans/sss` signed-in headless: console errors, failed requests, empty/blank states
- [ ] Render the Loan tab of `/payments/sss`, `Preview Report`, and `/payments/loans/new` headless

## Broken pages and links

- [ ] Decide the breadcrumb "Loans" parent: `/loans` (unreachable for non-admins) vs `/payments/sss?kind=LOAN` — fix label/href mismatch in `ProviderLoansHeader` + `ProviderLoansWorkspace`
- [ ] Footprint of the admin-only guard on `/loans`, `/loans/sss`, `/loans/reports` vs `View Loans List` visibility in `SssPaymentsPage`
- [ ] Replace the hard-coded `/loans/reports` in `SssProviderLoansToolbar` with a shared helper
- [ ] Audit row actions: ellipsis menu (View/Update/Delete), Generate Report dialog, Add/Edit loan dialogs, and Cancel/Back
- [ ] Confirm every Cancel/Back/post-save redirect lands on the page the user came from (`loanReportReturnHref`, `sssPaymentsListHref`, `loansListHref`)
- [ ] Check `/loans/posted-reports` and `/loans/reports` links from the dashboard and from `/loans/sss`

## Refactor

- [ ] Consolidate loan hrefs into `lib/payments.ts` (or a new `lib/loans.ts`) and replace all inline strings
- [ ] Resolve the two parallel loan-report UIs (`SssLoanReportGenerateDialog` vs `LoanReportPanel`) and the `useSssLoanReportPanel` re-export
- [ ] Confirm `components/sss/loans/SssHistoricalLoanReports.tsx` is unreferenced and remove it
- [ ] Align `ProviderLoansClient` page padding with the app standard (`p-4 sm:p-6`)
- [ ] Document the workflow in `TECHNICAL.md` (Loans List + Generate Report ruling)

## Verification

- [ ] `npm run test` passes
- [ ] `npm run lint` clean on touched files
- [ ] `tsc --noEmit` clean

# Iteration 2

- [ ] Headless QA of the fixed SSS Loans flow at desktop and 390px

## Open questions (answer before `implement`)

- [ ] Q1 — Breadcrumb parent for `/loans/sss`: keep `/loans` or point it straight at the SSS payment Loan list?
- [ ] Q2 — Should `/loans/sss` stay admin-only, or open to any user with the reports/payments permission (which is who sees `View Loans List`)?
- [ ] Q3 — Delete `SssHistoricalLoanReports.tsx` outright, or only unwire it?
- [ ] Q4 — Should the Pag-IBIG list (`/loans/hdmf`) also move from `LoanReportPanel` to the ruling dialog, or stay as-is?
