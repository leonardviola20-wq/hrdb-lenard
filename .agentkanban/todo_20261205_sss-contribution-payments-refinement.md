---
title: SSS Contribution Payments Refinement
lane: plan
created: 2026-12-05T00:00:00Z
updated: 2026-12-05T00:00:00Z
---

# Iteration 1 — SSS Payments header, tabs, toolbar, list columns, New route

- [x] Remove the header **Refresh** button from `/payments/sss` (keep `data.refresh` for post-save refetches; drop the now-unused `ArrowPathIcon` import and `actions` prop).
- [x] `PaymentsAgencyHeader`: add a bottom divider (`page-header-surface` + `border-b border-slate-200 pb-4`) so the header/subheader block is separated from the tabs, matching the shared `PageHeader` and the employer profile header.
- [x] `PaymentsAgencyHeader`: support an employer identity stack — **Name → Address → SSS Number**, unlabeled — via an `employerAddress` prop; keep the Pag-IBIG/PhilHealth single-line form when no address is passed.
- [x] `GET /api/reports/sss/employers?summary=1`: include `shortAddress` and `longAddress` in the projection (projection fix, not a UI fallback).
- [x] `useSssPaymentsData`: carry `longAddress`/`shortAddress` on `PaymentsEmployer` (keep the existing employer-id match and latest-request behaviour).
- [x] `PaymentsEmployerTabs`: add an opt-in `variant="underline"` (active tab = blue label + 2px underline, inactive = muted label, whole tablist on a hairline) and use it on SSS; Pag-IBIG/PhilHealth keep the pill style.
- [x] `app/globals.css`: add the `.payments-tabs-underline` / `.payments-tab-underline*` primitives next to the existing `.payments-tab*` rules (no changes to the pill classes).
- [x] Toolbar gutter: give the SSS toolbar no horizontal padding and remove the underline track's own padding, so `New`, the header, and the first tab share the page gutter (measured 297px each at 1280px).
- [x] `SssPaymentsListCard`: replace the `fr` grid with an explicit `SSS_PAYMENTS_COLUMNS` px track list (Period 180 · PRN 200 · Emp 64 · Amount 130 · Status 100 · Pay Date 130 · Trans Ref# 150 · Actions 136 = **1066**) applied as an inline `gridTemplateColumns`, with the sum driving `contentStyle.minWidth`.
- [x] Fix the **New** route: New is a client handler that calls `startSssContributionCreateIntent(employerId)` then pushes `sssContributionNewHref(employerId, { from: "sss-payments" })`, so the existing direct-create editor renders instead of the old list.
- [x] Make the direct-create exit return to `/payments/sss?employerId=…&kind=CONTRIBUTION` — `Content.tsx` handles `from=sss-payments` (cancel / save draft / save), and `SssReportsPage`'s save fallback plus its `SSS` breadcrumb link to the same list.
- [x] Checks: `npx tsc --noEmit` clean, scoped ESLint clean, `npm run test` 337 passed / 1 skipped / 0 failed. No href contract changed, so `lib/payments.test.ts` needed no edit (it already passes).
- [x] Browser check `/payments/sss?employerId=2&kind=CONTRIBUTION` and `&kind=LOAN` (no Refresh, divider present, name/address/SSS stack, underline tabs, New aligned, 1066px grid) and New → Generate Contribution Report → Cancel returns to the list; 390px pass with no horizontal page scroll.
- [x] Update `TECHNICAL.md` (Payments Iteration 13) and `.agentkanban/memory.md` with the final state.

# Iteration 2 — divider placement + list card grows with the page

- [x] Move the header hairline so it renders **after** the employer identity block: breadcrumb → title → subtitle → Name → Address → SSS number → rule → tabs. `PaymentsAgencyHeader` lost its own `border-b`/`pb-4`; the identity block draws the divider (`mt-3 border-t border-slate-200 pt-3`).
- [x] Let the list card auto-expand with the page: `SssPaymentsPage` `<main>` changed from `h-[calc(100dvh-8.5rem)] … max-h-[calc(100dvh-8.5rem)] overflow-hidden` to `min-h-[calc(100dvh-8.5rem)]`, list section got `overflow-hidden`, and the Suspense fallback matches.
- [x] Mobile treatment for the list card unchanged (full table with horizontal scrolling; only height behaviour changed) — no list-card column change, recorded here per `.clinerules`.
- [x] Verify: tabs sit below the identity's SSS number on both tabs; the card grows with content; no horizontal page scroll at 390px; `npx tsc --noEmit` clean, scoped ESLint clean, `npm run test` 337 passed / 1 skipped.
- [x] `TECHNICAL.md` (Payments Iteration 14) and `memory.md` updated.

# Iteration 3 — mobile New placement, one-year list, card scroll

- [x] Mobile `New` sits in its own left-aligned row **above** the `Contribution | Loan` rail below `sm`; from `sm` up it stays in the toolbar. One button node, one handler.
- [x] `Contribution payments · N records` (and Loan equivalent) left-aligned on mobile (`sm:ml-auto`).
- [x] Year filter has no "All years": the list shows **one applicable year** (newest available by default, max 12 rows, month descending).
- [x] Page frame viewport-bounded again so the list card fills the page and scrolls internally (`h-` + `max-h-` + `min-h-[26rem]` + `overflow-hidden`; list section `flex-1 overflow-hidden`).
- [x] Verify: mobile has exactly one visible New above the tabs at 25px; year options are the actual data years and rendered rows all match; rows scroll inside the card (203/529 mobile, 265/529 desktop); no horizontal page scroll. `npx tsc --noEmit` clean, scoped ESLint clean, 338 tests / 337 passed / 1 skipped.
- [x] `TECHNICAL.md` (Payments Iteration 15) and `memory.md` updated.

# Iteration 4 — breadcrumbs replaced, list column tuning, amount alignment + footer total

- [x] `SssPaymentsListCard` widths: Period **150**, PRN **230**, Emp **80** (min width **1066px**); Period renders `MMM YYYY` in caps via `formatPeriod`.
- [x] Amount column right-aligned in header and cells (`text-right tabular-nums`).
- [x] Footer amount total via `PaymentsCount amountTotal` (visible text is the amount only; "Total amount" is screen-reader only), summed in integer cents over the visible rows.
- [x] All four SSS-flow breadcrumbs replaced with `Payments › Employer › SSS › <Type>` + chevrons; `SSS` crumb now points at the Payments SSS list.
- [x] `SssContributionReportDialog.test.tsx` updated for the chevron trail and new hrefs.
- [x] Checks: `npx tsc --noEmit` clean, scoped ESLint clean, `npm run test` 338 tests / 337 passed / 1 skipped; browser verification of totals (₱964,700.00 Contribution, ₱120,944.52 Loan) and breadcrumbs.

# Iteration 5 — Generate Contribution Report: cards removed

- [x] Direct-create title block → shared `page-header-surface mb-4 border-b border-slate-200 pb-4` (was a rounded/shadowed card).
- [x] Form section → no `benefit-report-panel`/`overflow-hidden`; vertical padding only.
- [x] `EmployeeEntriesSection` → no `rounded-xl border`, no horizontal padding; hairline separators + `bg-white` totals bar.
- [x] `ReportPreview` → no `rounded-xl border p-4` wrapper; negative-margin sticky footer removed.
- [x] Left untouched: the create **modal** and the saved-report **View** dialog (they own their own chrome).
- [x] Verify at 1280×900 and 390×844: computed transparent background / `none` shadow / `0px` radius on header, form and entries; no horizontal page scroll; `npx tsc --noEmit` clean, scoped ESLint clean, 338 tests / 337 passed / 1 skipped.
- [x] `TECHNICAL.md` (Payments Iteration 18) and `memory.md` updated.

# Iteration 6 — Generate Contribution Report: fields, links, header parity

- [x] Employer selector replaced by a read-only identity block (Name / Address / SSS number) on the direct-create page; a hidden `employerId` keeps the form value. The create **modal** and **edit** flow keep their selector.
- [x] PRN · Applicable Month · Applicable Year · Amount Due aligned in one row (`lg:grid-cols-4`; all four labels share the same top).
- [x] Table links moved below the field row (`SSS contribution table · Effective Jan 2025`, `SSS loans`); removed from the form footer (`showContributionTableLink`) and from the entries totals bar.
- [x] Header→form gap 16px (`mb-4` on the header, `pb-4` on the form body, form top padding removed).
- [x] Breadcrumb→title gap aligned to 4px (`mb-1` on the crumb) and the direct-create page back to `p-0` so crumb, title and form share the 297px gutter.
- [x] Header typography matched: `benefit-report-title` + `mt-1 text-xs text-slate-700` subtitle (was `text-xl sm:text-2xl` + `text-sm`).
- [x] Empty-state copy in the entries table no longer references the removed employer selector.
- [x] Checks: `npx tsc --noEmit` clean, scoped ESLint clean, `npm run test` 337 passed / 1 skipped; browser measurements of both headers, desktop and mobile screenshots.
