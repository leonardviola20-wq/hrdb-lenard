# Iteration 1

- [x] Rename the sidebar **Reports** item to **Payments**; replace the Contribution/Loan sub-links with **SSS**, **PagIBIG**, **Philhealth**.
- [x] Rename the admin page-access label to Payments while keeping the `/reports/sss` permission href; allow `/payments*` in `hasPageAccess`.
- [x] Add `lib/payments.ts` (agency list, link builders, legacy redirect mapping) with tests.
- [x] Build `/payments`: employer filter + three agency cards with employer-gated actions.
- [x] Build `/payments/sss`: header, Employer Filter with Contribution | Loan tabs, New + Status + Year filters, paged list card with shared row actions.
- [x] Move the Pag-IBIG, PhilHealth, and contribution-report routes under `app/payments/*`.
- [x] Add `/reports/*` → `/payments/*` permanent redirects that forward the query string.
- [x] Point internal links, breadcrumbs, Back targets, and profile government-ID links at `/payments/*`.
- [x] Add Payments CSS primitives (filter bar, tabs, agency cards) to `app/globals.css`.
- [x] Fix Pay Date formatting (`MM/DD/YYYY`) and the page height/footer overlap found in the browser check.
- [x] Verify with `tsc --noEmit`, ESLint, `npm test` (327 passed), and a signed-in browser pass over `/payments`, both SSS tabs, New, Pag-IBIG, PhilHealth, and a legacy redirect.

# Iteration 2

- [x] Re-skin Pag-IBIG with the shared Payments header + agency employers/tabs.
- [x] Re-skin PhilHealth with the shared Payments header + agency employers/tabs.
- [ ] Decide whether the old contribution analytics charts return to `/payments`.

- [x] Keep shared employer dropdowns and Pag-IBIG New/Drafts menus outside card clipping; show employer-roster load failures.
- [x] Verify both agency employer selectors and employer-preserving view tabs with browser interaction checks; verify Pag-IBIG New menu visibility.
- [x] Run final TypeScript, scoped ESLint, and test checks; record full-repository lint blockers in the task.
- [x] Update TECHNICAL.md and project memory for Iteration 2.

# Iteration 3
- [x] Replace Payments sidebar dropdown with a direct Payments dashboard link.
- [x] Give each agency page one outer card with an unboxed header, toolbar, tabs, and results; remove header Back buttons and duplicate employer selectors.
- [x] Preserve existing agency workflows and employer query context; remove unused selector roster fetches from Pag-IBIG/PhilHealth.
- [x] Verify all three loaded agency pages in browser screenshots and DOM checks; run TypeScript, scoped ESLint, tests, and full lint (existing repository-wide failures recorded).
- [x] Record the refinement in TECHNICAL.md, task conversation, and memory.

# Iteration 4
- [x] Fix responsive employer dropdown geometry and remove nested agency surfaces.
- [x] Add lightweight employer-scoped summary projections and dashboard history/pending previews, with classification tests.
- [x] Verify browser desktop/mobile, types, lint and tests; update documentation/task memory.

# Iteration 5
- [x] Fix stale `/reports/*` navigation targets (delete-report route, Pag-IBIG account setup, PhilHealth view/create redirects, dashboard shortcut) and update affected tests.
- [x] Audit breadcrumbs and verify in browser that no in-app navigation hits `/reports`.

# Iteration 6
- [x] Rename the first breadcrumb segment from Contribution to Payments and link it to `/payments?employerId=…` in the SSS list, direct-create, report view dialog, and invalid-params page.
- [x] Update the report dialog test and verify all four breadcrumbs in the browser with employer preservation.

# Iteration 7
- [x] Return `sss`/`hdmf`/`phic` in the employer summary API so the SSS page shows the real number.
- [x] Drop the provider-number labels from the shared Payments header (all three agencies).
- [x] Align the SSS `New` button with the Contribution tab and remove the redundant list-card heading.
- [x] Make the SSS title and breadcrumb follow the active tab (`SSS Payments - Contribution|Loan`, `Payments > SSS > Contribution|Loan`).
- [x] Fix the mobile SSS list collapse caused by the global `min-width: 100%` rule overriding the card's 880px minimum.
- [x] Verify both tabs, desktop and mobile, in the browser; run TypeScript, scoped ESLint, and the full test suite.

# Iteration 8
- [x] Give SSS and PhilHealth list cards their own Status column (SSS moves the pill out of Details); keep Pag-IBIG's existing one.
- [x] Remove pagination from the SSS, Pag-IBIG, and PhilHealth list cards and replace the pagers with a plain count footer.
- [x] Make each list card the internal scroll region (bounded page height + scrollable table wrapper).
- [x] Verify all three lists at a short viewport (rows render, no pager, card scrolls, page does not grow) and run TypeScript, scoped ESLint, and tests.

# Iteration 9
- [x] Add the mandatory mobile-support rule, the "ask about list-card mobile treatment" rule, and the scroll/return-state invariants to `.clinerules`.
- [x] Carry the selected employer back to the Payments dashboard from every agency breadcrumb (`returnEmployerId`).
- [x] Fix mobile overflow found during verification (table containment + `min-w-0` on the SSS page frame).
- [ ] Confirm the desired mobile treatment for Payments list cards (horizontal scroll vs compact layout vs hidden columns).

# Iteration 10
- [x] `/payments` is charts only: removed the Employer Filter and the three agency cards; `ReportsDashboardAnalyticsCard` is mounted under the `Payments` page header with its chart panels unboxed (one panel per provider, no card-in-card).
- [x] Normalised large totals so they no longer break mid-number (`break-all` removed from the provider summary values).
- [x] Deleted the agency-card chain (`PaymentsAgencyCard`, `PaymentsAgencySummary`, `usePaymentsAgencySummary`, `landing/agencySummary` + test) — nothing imports them.
- [x] New `/payments/employers?employerId=…` page: breadcrumb `Payments > Employer`, header with employer name (top), address (middle), SSS number (bottom) and no labels, status badge, and one summary panel per agency (payment history + pending, existing `view=summary` data) with an "Open <agency>" link.
- [x] Employer selector confirmation: `PaymentsEmployerSelect` supports draft-then-confirm (`confirmationLabel`, `onConfirm`, `errorMessage`, `confirmError`). Choosing an option only stages it; **OK** navigates to the selected employer. The selector keeps its immediate `onChange` behaviour without a label, and its geometry (288px trigger/popup, stacked OK on mobile) is unchanged.
- [x] Sidebar: added **Employer Profile** → `/payments/employers` (same `/reports/*` gate); Payments stays active only on its own routes.
- [x] Agency breadcrumbs gain a `Payments > <agency> > Employer` link that returns to the selected employer page (carrying `employerId`).
- [x] `GET /api/employers?summary=1` returns the read-only employer projection (list, or `employerId=` single record) behind the shared `authorizeReports` gate, so Payments users need no `/employers` permission; 400/404 handled.
- [x] Employers details dialog no longer shows the `Government registrations` section (add/edit form fields unchanged).
- [x] Tests: `paymentsEmployersHref` in `lib/payments.test.ts`, `lib/paymentsEmployerProfile.test.ts`, `lib/paymentsEmployerSummary.test.ts` (moved under `lib/` so `npm run test` collects them), and `components/payments/shared/PaymentsEmployerSelect.test.tsx` (vitest).
- [x] Verified: tsc clean, scoped ESLint clean, `npm run test` 337 passed / 1 skipped, vitest selector tests pass; browser pass on `/payments` (3 chart panels, no extra card), `/payments/employers` (OK flow: header Mizan Food OPC → Basirat OPC, URL `?employerId=2`, provider numbers per agency), not-found state, SSS breadcrumb `Payments > SSS > Employer`, Employers dialog without the government section, and 390px on both pages with no horizontal page scroll.
- [ ] Mobile list-card treatment question from Iteration 9 is still open (no list card changed in this iteration).

# Iteration 11
- [x] Moved the employer selector + employer profile into `/payments` (the dedicated `/payments/employers` route and `PaymentsEmployerPage` are deleted); the employer is page state, not URL state.
- [x] After **OK**, the Payments heading and employer selector are hidden and the confirmed employer's profile (name / address / SSS number, status) plus the three agency summary cards render in their place.
- [x] Agency breadcrumbs removed from the cards; `Employer > <Agency> > <Type>` now appears only on the agency page itself (`PaymentsAgencyHeader` with `returnEmployerId`): `Employer > SSS > Contribution|Loan`, `Employer > PagIBIG > Payments`, `Employer > PhilHealth > Reports`.
- [x] Removed the **Employer Profile** sidebar entry and its active-state special case; the agency breadcrumb no longer links to a separate employer route.
- [x] Deleted `paymentsEmployersHref`/`PAYMENTS_EMPLOYERS_HREF` and their test; `EmployerAgencyPanel` links via the new `employerAgencyLinks` map.
- [x] Verified: tsc clean, scoped ESLint clean, 336 tests pass / 1 skipped; browser: before OK → heading + selector + charts, after OK → no heading/selector, profile shows name, address, SSS/HDMV/PHIC numbers and 3 cards with no breadcrumbs; `Employer > SSS > Contribution` and `Employer > SSS > Loan` on the agency pages; no horizontal page scroll at 390px.
- [x] Breadcrumb at the top of the confirmed employer view (`Payments > Employer` → `/payments`, resets to the selector); removed the `Employer Filter` label from the selector.
- [x] Padding from the header to the selector measured at 20px (the shared `PageHeader` bottom `mb-5`), confirmed in the browser.
- [x] Made the 16px page-header gap global: `PageHeader` now uses `mb-4` (both branches), the Payments page's temporary `-mt-1` was removed, and `.clinerules` documents the 16px header spacing invariant.
- [x] Breadcrumb trail is now `Payments > Employer > <Agency> > <Type>` on every agency page; `Payments` → `/payments`, `Employer` → `/payments?employerId=…` (the same employer still open), and the agency/type segments carry the current view.
- [x] Added the missing type segments for Pag-IBIG (`Payments` / `Employee List`) and PhilHealth (`Reports` / `Employee List`) through `breadcrumbTail`.
- [x] `/payments` accepts `?employerId=` again (server reads it into `initialEmployerId`) and the employer profile header puts the status badge beside the name with a 64px logo.
- [x] Verified all five agency trails in the browser (SSS Contribution/Loan, Pag-IBIG, PhilHealth Reports/Employee List) with `Employer -> /payments?employerId=9`; 337 tests pass / 1 skipped, tsc and scoped ESLint clean.
