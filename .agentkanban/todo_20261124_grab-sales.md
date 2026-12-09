# Iteration 1

- [x] Add GrabSale Prisma model + User relation, create migration and regenerate client
- [x] Register /grab-sales in lib/pageAccess.ts (PAGE_ACCESS_OPTIONS; admin assigns via Admin Dashboard)
- [x] Create lib/grab-sales.ts calculation utils + unit test (commission 15%, earnings, totalEarnings)
- [x] Create app/api/grab-sales/route.ts (GET paginated list filtered by month+branch, POST create with auth + computed money)
- [x] Create components/grab-sales/ sub-components (GrabSalesHeader, GrabSalesEntryForm, GrabSalesList) + useGrabSales hook
- [x] Create app/grab-sales/page.tsx
- [x] Add GrabSales button to components/Sidebar.tsx (gated by accessiblePages /grab-sales)
- [x] Run tsc --noEmit, eslint, vitest; verify in npm run dev
- [x] Align Grab Sales toolbar with Purchasing page UI style (Add Sales button first + month/year/branch filters in one toolbar card; mobile filter collapse)
- [x] Run tsc --noEmit, eslint, vitest; verify in npm run dev
- [x] Refinement: align toolbar padding with header card; remove labels; auto-resize filters; refresh as icon button
- [x] Refinement: Add Sales opens entry form in popup dialog; check save routine
- [x] Refinement: investigate list card "Unable to load sales entries" / previously added sales not showing

# Iteration 2

- [x] Run Grab Sales calculation unit tests
- [x] Run full workspace unit test suite
- [x] Run TypeScript typecheck
- [x] Verify Prisma model and migration
- [x] Record save-success and API access review findings

# Iteration 3

- [x] Align the page heading, toolbar, modal, and list card with shared app UI patterns
- [x] Correct the save result handling so failures stay visible and preserve form values
- [x] Enforce Grab Sales page access in the API and surface database-save failures clearly
- [x] Add focused regression coverage for failed and successful form submission behavior
- [x] Run focused tests, TypeScript, lint, and check migration status without applying it (database is up to date; authenticated browser save/list smoke test unavailable without a signed-in session)

# Iteration 4

- [x] Ensure a successful save switches the list to the saved entry's month/year/branch so it cannot be hidden by stale filters; default new entries to the selected branch
- [x] Add regression coverage for the saved-entry filter refresh behavior
- [x] Run focused tests, TypeScript, lint, and the full workspace test suite; authenticated database smoke test remains unavailable without a signed-in session

# Iteration 5

- [x] Diagnose `.env.local` migration failure: SssReport creator index absent despite the creator migration being marked applied; no unfinished task/migration found that intentionally removed it before Grab Sales
- [x] Recover `.env.local` by recreating the exact expected index, marking the failed Grab Sales attempt rolled back, and deploying the unchanged migration
- [x] Verify `GrabSale` exists, no rows were created, and both `.env` and `.env.local` report migration status up to date

# Iteration 6

- [x] Make Merchant Promo optional in the sales entry form; use zero when blank
- [x] Replace free-text Branch with a dropdown of the Grab Sales branch choices
- [x] Add regression tests and run focused tests, typecheck, and lint

# Iteration 7

- [x] Reorder New Sales Entry fields to Branch, Date, Number of Orders, Order Value, Merchant Promo, and Adjustments
- [x] Add a regression test for the New Sales Entry field order
- [x] Run focused Grab Sales tests, TypeScript validation, and lint


# Iteration 8
- [x] Add optional employer association with an additive migration preserving legacy entries; scope list and save/update operations by selected employer
- [x] Add employer selector before Add Sales, then filters and refresh; show selected employer name in list-card header
- [x] Add icon-only Edit/Delete actions (with delete confirmation); hide Branch and Earnings and format Date as MM/DD/YYYY
- [x] Add list regression coverage and update Grab Sales technical documentation
- [x] Run focused Grab Sales tests (5), full workspace tests (239), TypeScript, changed-file lint, and Prisma schema validation; Prisma client regeneration remains blocked by a locked Windows query-engine DLL, and migration application requires explicit authorization


# Iteration 9
- [x] Remove the Employer toolbar selector and put Branch first before Add Sales; retain existing employer data/list heading behavior
- [x] Run focused Grab Sales tests (5), TypeScript, and changed-file lint; update technical notes and project memory


# Iteration 10
- [x] Move list data scrolling inside the card; keep heading/footer anchored and refine toolbar/list top-bottom padding
- [x] Sort list entries by date ascending with deterministic same-date ordering
- [x] Move View/Edit/Delete into an Action-column ellipsis popover menu with outside/Escape dismissal and a View details dialog
- [x] Enforce unique Grab Sale date+branch in POST/PATCH (transactional check with advisory lock); unique-index migration remains blocked by existing duplicate rows
- [x] Add regression coverage for list menu/sorting and date/branch duplicate checks
- [x] Run focused tests, workspace tests, TypeScript, and lint; update technical documentation and task notes

# Iteration 11
- [x] Remove pagination from the Grab Sales list: the API returns all filtered entries, the page drops page state and Previous/Next controls, and the totals cover the full filtered set
- [x] Update list tests, hook, and refresh-filter helper for the unpaginated list; run focused tests, workspace tests, TypeScript, and lint

# Iteration 12
- [x] Add a Branch column to the list showing abbreviated branch codes: Arya 2 → A2, Greenhills → GH, Shangri-la → AS, Magnolia → AM, Yasuo → YS (blank branch shows a dash)
- [x] Add the full branch to the View dialog and refine the dialog's layout (sectioned Sales/Result fields, branch badge, emphasized total)
- [x] Show the selected branch label at the top right of the list-card header when a specific branch filter is active
- [x] Format money as 0,000.00 with grouped thousands via a shared formatter
- [x] Update regression tests and run focused tests, workspace tests (242), TypeScript, and lint

# Iteration 13
- [x] Auto-load defaults: Branch selector starts at Shangri-la and Month filter starts at the current month
- [x] Show the Branch column only when the Branch filter is "All branches"; hide it for a specific branch
- [x] Move the branch label below the "Daily sales entries" heading as plain slate text, remove its blue badge styling, and put the entries count at the top-right of the header
- [x] Cap the list card's visible rows at 10 on full-screen viewports, adjusting with screen resolution (internal scroll for the rest)
- [x] Update regression tests; run focused tests, workspace tests (242), TypeScript, and lint

# Iteration 14
- [x] Refine the Total Earnings formula: Commission = 15% of (Order Value − Merchant Promo); Earnings = Net − Commission; Total Earnings = Earnings − Adjustments
- [x] Update lib/grab-sales.ts helpers, both API routes, and the entry form's live calculation (via the shared computeGrabSaleMoney)
- [x] Existing rows keep stored amounts; new/edited saves recompute under the new formula
- [x] Add/adjust unit tests with a worked example; run focused tests, workspace tests (243), TypeScript, and lint

# Iteration 15
- [x] Auto-refresh the list card after every successful save: always explicitly fetch the saved entry's scope once, removing the filtersChanged conditional
- [x] Guard the hook against duplicate concurrent fetches (latest-request-wins) so the effect refetch stays harmless
- [x] Regression coverage verified via the workspace suite; save path is covered by the existing focused suites
- [x] Run focused tests, workspace tests, TypeScript, and lint; update technical documentation

# Iteration 16
- [x] Add an icon-only Print button to the list-card header opening a two-option menu: Monthly and Yearly
- [x] Monthly prints the selected month/year entries; Yearly prints all months of the selected year (branch/employer filters apply to both), using a print snapshot that does not disturb the on-screen filters
- [x] Build the print design: report header (title, period, branch, employer, timestamp), full-width bordered table with full branch names, totals footer, and print-only chrome hiding via #grab-sales-print-overlay rules in app/globals.css
- [x] Update regression tests; run focused tests, workspace tests (243), TypeScript, and lint; document the print layout

# Iteration 17
- [x] Print table: right-align money (reaffirmed via `grab-sales-print-col-money`), center the # Orders quantity column, remove the Branch column (table is 7 columns: Date, # Orders, five money columns; colSpans already match)
- [x] Print header order: Branch line, then employer Address (falls back to "Address not set"), then "Month Covered" with Month Year; timestamp moved to the footnote as "Printed:"
- [x] Printed dates use MM/DD/YY (two-digit year) via the print `formatDate`; the on-screen list stays MM/DD/YYYY
- [x] Employer address is available on the print payload: `page.tsx` passes `selectedEmployer.longAddress || shortAddress` into `GrabSalesPrintData.employerAddress`
- [x] Added `components/grab-sales/GrabSalesPrintReport.test.tsx` (7 tests: header order, address fallback, MM/DD/YY dates, column set/order alignment, money alignment/total emphasis, footnote contents)
- [x] Run focused print tests (7), full npm test suite (243 pass), TypeScript clean, and eslint clean on changed files

# Iteration 18
- [x] Yearly print becomes a monthly-summary table: `GrabSalesPrintReport` aggregates entries into 12 fixed month rows (summed orders and money) with a year totals footer — no daily rows
- [x] Monthly print with no entries renders one zero-valued row dated the 1st of the covered month (period/report date still shows) plus a "No sales entries" footnote, replacing the bare empty message
- [x] Employer address for print now resolves from the Employers data by selected branch: `GET /api/grab-sales` includes `branches` in the employers snapshot, `useGrabSales` carries it, and `page.tsx` matches `employer.branches` to the branch (applying the "Arya 2" → "Arya Level 1" mapping pattern), falling back to the selected employer's `longAddress || shortAddress` and then "Address not set"
- [x] Print fits a single Letter page: `@page { size: letter portrait; margin: 0.25in }`, report capped at 10.5in with hidden overflow, fixed table layout with 2px padding and broken/hidden overflow cells, header/footer kept in the row group flow
- [x] Update regression tests (yearly aggregation rows/footnote, monthly zero row, empty-state removal, address source) and run focused tests (21), workspace tests (243), TypeScript, and lint

# Iteration 19
- [x] Add banded (striped) rows to the on-screen Grab Sales list: alternate `bg-slate-50` on odd row indexes with hover states intact
- [x] Add banded rows to the printed report via `app/globals.css` (`.grab-sales-print-table tbody tr:nth-child(even)` light-gray fill with print-color-adjust)
- [x] Add regression tests for both (list banding by row index; print table tbody row count under the banding stylesheet)
- [x] Run focused grab-sales tests (18), full npm test suite (243 pass), TypeScript clean, eslint clean on changed files

# Iteration 20
- [x] Diagnose the blank second print page: report content is short, so the spill comes from print-flow layout (hidden-but-flow-occupying body chrome plus the overlay's own margins/box growth), not report size
- [x] Tighten print CSS: overlay capped at 9.5in with `overflow: hidden` and `box-sizing: border-box`, footnote gets `break-inside: avoid` / `page-break-after: avoid`, and the table header row is pinned to a fixed 24px height so the first page can't over-inflate
- [x] Re-run focused grab-sales tests (21 pass), TypeScript clean
- [ ] Confirm one-page output in a signed-in browser print preview (unavailable in this session; paper pagination is browser-rendered)

# Iteration 22
- [x] Root-cause the persistent second page: the overlay uses the visibility-hiding pattern, so all page content (header, toolbar, list card) still occupies print flow at full height and paginates even though it's invisible — the cap on the overlay itself can't remove that flow height
- [x] Fix `app/globals.css`: `display: none` all flow siblings of the print overlay while printing (matching the attendance/loan `display:none` patterns), reset `body`/`main` height, min-height, padding, and overflow so only the report occupies the print flow, and switch the overlay to `position: static` with no self-padding (the `@page` 0.25in margin supplies the inset)
- [x] Re-run focused grab-sales tests (21 pass), full npm test suite (244 pass)
- [ ] Confirm one-page output in a signed-in browser print preview (pagination is browser-rendered; no authenticated session available here)

# Iteration 23
- [x] Margin fix: `@page` now declares only `size: letter portrait` so the print dialog's margin setting applies cleanly; removed the overlay/table `max-height` and `overflow: hidden` caps that clipped or broke when margins were adjusted (single-page fit relies on Iteration 22's `display: none` flow removal plus the short report content)
- [x] Alignment fix: scoped the column rules to `.grab-sales-print-table .grab-sales-print-col-num` (centered quantity) and `.grab-sales-print-table .grab-sales-print-col-money` (right-aligned values) so they outrank the base `text-align: left` cell rule that was overriding them
- [x] Re-run focused grab-sales tests (21 pass), full npm test suite (244 pass)
- [x] Belt-and-braces: `break-after: avoid-page` on `#grab-sales-print-overlay` so a page break can't originate after the report container (the last possible spill source after the flow-content removal and margin fixes)

# Iteration 24
- [x] Second page persists per user's print screenshot: the earlier selectors only matched `main > *`/`main ~ *`, but the app shell nests deeper (`body > div.flex > div#app-page-card > main`), so siblings like the page footer/header widgets and the app wrapper's own `min-h-screen`/`min-h-full`/flex-chain still set the flow height
- [x] Replace with universal `:has()`-based rules in `app/globals.css`: every element that is neither the report nor an ancestor of it gets `display: none` (`body ... *:not(#grab-sales-print-overlay):not(:has(...))`), while every ancestor of the report is collapsed (`display: block`, static, zero margin/padding/border, `height/min-height/max-height` reset, overflow visible) — plus `html`/`body` height reset
- [x] Re-run focused grab-sales tests (21 pass), full npm test suite (244 pass)
- [ ] Confirm one-page output in a signed-in browser print preview (pagination is browser-rendered; no authenticated session available here)
- [x] Resolve the print address from the Employers data by matching the selected branch to `Employer.branches` with the Grab Sales → Employer branch mapping (Arya 2 → Arya Level 1, Arya 1 → Arya 1, Magnolia → Arya Magnolia, Shangri-la → Arya Shangri-la; unknown branches pass through as-is)
- [x] Add `getGrabSaleEmployerBranch` + `resolveGrabSalePrintAddress` to `lib/grab-sales.ts` (case-insensitive match, unique address wins, null on none/multiple), use it in `page.tsx` with the selected employer's own address as fallback
- [x] Add unit tests for the employer-branch mapping and address resolution (mapping table, address lookup per branch, case/whitespace-insensitive match, shortAddress fallback, null on no match/blank addresses); run full npm test suite (244 pass), focused grab-sales tests (21 pass), TypeScript clean, eslint clean

# Iteration 25
- [ ] Replace the shared Grab Sales/Purchasing heading card with the standard title/subtitle header and bottom divider, retaining Purchasing breadcrumbs
- [ ] Update `TECHNICAL.md` and project memory to describe the shared header treatment
- [ ] Verify the change at mobile and desktop sizes and run component tests, TypeScript, and lint
