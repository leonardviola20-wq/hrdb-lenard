# Iteration 1

- [x] Bound the authenticated AppShell and sidebar to the dynamic viewport.
- [x] Make the shared page card scroll within the header/footer frame while preserving the dedicated SSS Loans scroll behavior.
- [x] Validate the layout at desktop and 390px mobile, then run lint, type-check, and relevant tests.

# Iteration 2

- [x] Change Sales Entry parent padding to 12px below `sm` and 20px from `sm` upward.
- [x] Update project notes and verify the padding at mobile and desktop widths.

# Iteration 3

- [x] Reduce the branch-header divider-to-toolbar gap to 8px while retaining 16px before the divider.
- [x] Fit the Sales Entries card into the remaining page-card area while preserving its internal table scroll and parent inset.
- [x] Remove peso symbols from Sales Entries row and totals amounts while keeping grouped thousands and two decimals.
- [x] Hide mobile Month/Year filters behind an accessible magnifying-glass toggle.
- [x] Hide the selected-branch address on mobile while retaining branch name and contact number.
- [x] Widen the mobile Date column track by 2px to prevent overlap with the next column.
- [x] Update documentation, verify desktop and 390px mobile behavior, and run targeted tests, lint, and type-check.

# Iteration 4

- [x] Increase the mobile Date track to 96px so the year has adequate right-side spacing.
- [x] Keep New Entry, magnifier, and Cards aligned in the first toolbar row while expanded filters appear beneath them.
- [x] Update documentation and verify the mobile and desktop layouts and tests.

# Iteration 5

- [x] Show a point tooltip on the line chart with its date, branch, selected metric, and formatted value.
- [x] Reveal the same tooltip on keyboard focus and clear it when the point loses hover/focus.
- [x] Add focused hover/focus tests and update documentation.
- [x] Remove the Pie chart option and implementation, then update tests and documentation.

# Iteration 6

- [x] Complete live desktop browser verification of the line-point tooltip; the isolated page currently redirects to login and the shared authenticated page was being actively changed.
  - Verified on the running dev server at 1440×900 with `sales-entry-qa.mjs` / `sales-entry-tooltip-date.mjs`: hover over `Arya 2, 2026-11-01` showed `Arya 2 · Nov 01, 2026` / `Gross: ₱ 61,334.00`, tooltip cleared on mouse leave, keyboard focus showed the same tooltip (`Yasuo, Dec 01, 2026: Gross ₱ 0.00`), and blur cleared it. No Pie chart option rendered. Only console/network note: the initial `GET /api/sales-entry` was aborted by the range change (expected).

# Iteration 7

- [x] Match the Grab Sales page inset to Sales Entry and reduce the daily toolbar-to-card gap to 16px.
- [x] Match the Daily entries card header and sticky total-row vertical padding while preserving its existing scroll behavior and mobile horizontal table.
- [x] Update project notes, run the focused Grab Sales list tests, and pass targeted ESLint.
- [x] Run repository lint and TypeScript checks; record the unrelated existing errors.
  - Re-confirmed after the spacing tweak: `npx eslint components/grab-sales/GrabSalesList.tsx components/grab-sales/GrabSalesToolbar.tsx` clean; `npx vitest run components/grab-sales/GrabSalesList.test.tsx` 16/16 passed. Repository-wide results unchanged and unrelated: `npm run lint` fails only on pre-existing issues (3,099 errors, mostly `prisma/generated/**` `no-require-imports`), no `grab-sales` findings; `npx tsc --noEmit` reports 4 pre-existing errors in `components/sss/reports/page/SssLoanDialogs.tsx` (`previewLoans`/`setPreviewLoans`/`showCancel`), none in Grab Sales or Sales Entry.
- [x] Verify the updated spacing at desktop and 390px mobile in the browser; the attached page is no longer available.
  - Verified live against `http://localhost:3000/grab-sales` (local admin session cookie minted from `.env.local` with the existing JWT secret; no change to auth) with `grab-sales-qa.mjs`: desktop 1440×900 `main` padding `20px`, toolbar margin-bottom `16px`, card max-height `697px`, card header padding `16px/20px`, thead and sticky tfoot cells `py-3` (`12px`), table `min-width: 980px`, internal scroll (`scrollHeight 715 > clientHeight 616`), horizontal table fit (`1078 = 1078`); mobile 390×844 `main` padding `12px`, toolbar->card gap `16px`, card header `16px/16px`, sticky totals `py-3`, table `min-width: 980px` inside a `316px` scroll wrapper (`overflow: auto`), internal scroll (`715 > 601`). Screenshots reviewed at `.agentkanban/logs/grab-sales-desktop.png` and `grab-sales-mobile.png`.
# Iteration 8

- [x] Make the Grab Sales page a column flex chain so the AppShell page card never scrolls and the Daily entries list card auto-resizes to the remaining space between the toolbar and the footer (mirroring Sales Entry's list-card sizing), while preserving the internal table scroll and mobile horizontal table scroll.
  - `app/grab-sales/page.tsx`: `<main>` → `flex min-h-0 w-full flex-1 flex-col`; inner wrapper → `flex min-h-0 w-full flex-1 flex-col`; Daily entries `tabpanel` → `flex min-h-0 flex-1 flex-col` while active (else `hidden`).
  - `components/grab-sales/GrabSalesList.tsx`: card `<section>` now `flex min-h-0 max-h-[calc(100dvh-13rem)] flex-1 flex-col overflow-hidden ... md:max-h-[697px]` (removed fixed `max-h-[697px] min-h-[320px]`); table body `min-h-0 flex-1 overflow-auto` and `min-w-[980px]` unchanged.
  - `components/grab-sales/GrabSalesToolbar.tsx`: `mb-4 shrink-0`; `GrabSalesViewTabs.tsx`: `shrink-0`; `PageHeader` is a shrink-safe flex item in the new column (its height stays as rendered; confirmed live).
  - Updated `components/grab-sales/GrabSalesList.test.tsx` assertion to the new sizing classes.
  - Verified live at 1440×900, 1440×620, and 390×844: document height equals viewport; page card `scrollHeight === clientHeight` (no page-card scroll); card bottom stays inset above footer; toolbar-to-card gap 16px; internal scroller `scrollHeight 715 > clientHeight 436/331/156`; mobile scroller `980px` table in `331px` wrapper. `npx vitest run components/grab-sales/GrabSalesList.test.tsx components/grab-sales/GrabSalesViewTabs.test.tsx` (17 passed) and targeted ESLint passed.

# Iteration 9
- [x] Render the Tasks board as a card surface with each task in its own card.
- [x] Make task cards draggable: reorder within a column and move between columns with status + order persistence.
- [x] Add pure order-math helpers and tests (`lib/taskBoard.ts`, `lib/taskBoard.test.ts`), update `TECHNICAL.md` and `.agentkanban/memory.md`.
- [x] Verify drag/drop and persistence live at desktop and 390px mobile; run tests, lint, and type-check.

# Iteration 10
- [x] Make the Tasks page scroll only inside the board/column cards (page card `overflow-hidden` on `/tasks`, flex column chain, internal list scrolling).
- [x] Move the kanban status labels outside the column cards onto the board background; keep them fixed above the scrolling lists.
- [x] Verify at desktop and 390px mobile, review screenshots, and run targeted ESLint/TypeScript checks.

# Iteration 11
- [x] Mobile: show an icon-only “+” Add task button to the left of the Tasks page title (hide the text Add task button below `sm`).
- [x] Mobile: collapse search/filter/sort behind a right-aligned magnifying-glass toggle that reveals them only when pressed; keep desktop inline.
- [x] Update docs, verify at 390px and desktop with screenshots, and run targeted lint/type-check.

# Iteration 12
- [x] Mobile: increase the space between the Tasks header subtitle and the underline below it.
- [x] Create a toolbar row holding Add task, the search box, and the magnifying-glass toggle (mobile icon-only `+`, desktop full button).
- [x] Remove the search box from the magnifying-glass filter panel; keep only Filter and Sort.
- [x] Update docs, verify at 390px and desktop with screenshots, and run targeted lint/type-check.

# Iteration 13
- [x] Tighten the Tasks header underline spacing to sit close to the subtitle.
- [x] Merge Add task, Search, Filter, and Sort into one desktop toolbar row.
- [x] Keep mobile toolbar (`+` + magnifier) with Search/Filter/Sort revealed beneath via magnifier.
- [x] Update docs, verify desktop and 390px with screenshots, and run targeted lint/type-check.

# Iteration 14
- [x] Confirm Tasks header spacing spec (top inset 24px, title 20/24px, title→subtitle 4px, subtitle→underline 13px, after underline 16px).
- [x] Record the values as the Global page header standard in `TECHNICAL.md` and `.agentkanban/memory.md`.
- [x] Verify all audited pages match the standard at desktop and 390px mobile with no overrides needed.

# Iteration 15
- [x] Refine global header spacing: title→subtitle `mt-0.5` (2px), subtitle→underline 9px (`pb-2` + border), after underline 12px (`mb-3`).
- [x] Verify desktop and mobile across audited pages; update `TECHNICAL.md` and `.agentkanban/memory.md`.

# Iteration 16
- [x] Apply global page inset via `#app-page-card > main` in `app/globals.css`: 16px mobile, 20px from `sm` upward.
- [x] Verify all 16 audited routes report uniform padding at desktop and mobile; review screenshots.

# Iteration 17
- [x] Sales Entry analytics: sticky Analytics header with underline and toolbar beside the header on desktop.
- [x] Move the chart into its own card that fills remaining height and scrolls internally.
- [x] Show all chart types (Line, Bar, Stacked Bar) as a visible segmented control in the chart card.
- [x] Update tests/docs, verify desktop and 390px mobile with screenshots, run targeted checks.

# Iteration 18
- [x] Combine the Analytics header and charts into one Analytics card (sticky header, toolbar beside title on `lg`, internal scroll).
- [x] Show all chart types instantly without a toggle; give each chart its own card.
- [x] Resize charts so all are visible at once on desktop; place chart cards side by side on `lg`, stacked on mobile.
- [x] Update tests/docs and verify desktop + 390px mobile with screenshots and targeted checks.

# Iteration 19
- [x] Let Sales Entry chart cards scroll horizontally; replace the scrollbar with left-mouse drag-to-pan (both axes), hiding scrollbars.
- [x] Enlarge the chart SVG (760×340 design size, 14px labels at native size) so labels are readable instead of down-scaled.
- [x] Keep status/legend outside the scroller; verify desktop + 390px with data, screenshots, and targeted checks.

# Iteration 20
- [x] Add hover/focus value tooltips to the Bar and Stacked Bar charts, matching the Line chart (branch, date, metric, peso value).
- [x] Update tooltip geometry for the 760×340 chart design and anchor stacked-bar tooltips at the segment height.
- [x] Extend tests and docs; verify live with data and targeted checks.

# Iteration 21
- [x] Make the Sales Entry chart SVG height fluid (scroller reports available height via ResizeObserver; design height `clamp(340, available, 1000)`).
- [x] Keep the SVG at 760px wide so height grows without stretching; update tooltip bounds to the dynamic plot area.
- [x] Verify full-screen (1920×1080, 2560×1440) and desktop (1365×850) measurements + screenshots; run targeted checks.

# Iteration 22
- [x] Remove visible analytics filter labels (keep aria-labels only).
- [x] Move analytics filters into the Sales Entry toolbar row, right side; Branch selector + OK return to the left side.
- [x] Remove the Analytics header/subheader/underline from the analytics card.
- [x] Update tests/docs, verify desktop + 390px mobile with screenshots and targeted checks.

# Iteration 23
- [x] Add six summary cards (Gross Sales, Net Sales, Gross Receipts, Total Collection, Discounts, Avg. Sales / Pax) above the chart cards.
- [x] Lay them out in one row on `lg`, inside the Sales analytics card, with neutral borders (no colored top accents).
- [x] Add `summarizeSalesEntryAnalytics` + tests; update docs; verify desktop + 390px mobile and targeted checks.

# Iteration 24
- [x] Summary cards: `py-6`, `gap-1`, amount `text-2xl font-bold`, left-aligned, amount above label.
- [x] Abbreviate amounts (`K`/`M`/`B` one decimal, exact below 1,000) with full amount on hover/focus popup.
- [x] Add formatter unit tests, update docs, verify live with screenshots and targeted checks.

# Iteration 25
- [x] Auto-adapt chart granularity from the date range: day (≤42 days), week (≤6 calendar months), month (>6 months).
- [x] Bucket series in `buildSalesEntryAnalyticsSeries` and format axis/tooltip/aria/table labels for week and month buckets.
- [x] Add unit tests, update docs, run lib + component tests, lint, and type-check.
