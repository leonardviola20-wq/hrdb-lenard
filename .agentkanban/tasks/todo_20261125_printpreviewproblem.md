# Task: Fix the print preview in Grab Sales Report (task_20261125_printpreviewproblem)

# Iteration 1

- [x] Read the page component, print report component, and print CSS; locate the root cause
- [x] Root cause 1 (CSS): the universal print hide rule hid the overlay's DESCENDANTS (`:has()` only matches ancestors), blanking the report content in the preview
- [x] Root cause 2 (JS): `window.print()` could fire before React committed the overlay; the single-attempt DOM guard silently dropped printing instead of retrying
- [x] Fix the print CSS: exclude `#grab-sales-print-overlay *` from the hide rule and add an explanatory comment
- [x] Refactor the print orchestration out of `app/grab-sales/page.tsx` into a `useGrabSalesPrint` hook (SRP, injectable address resolver/URL builder/print fn) with unit tests
- [x] Make the print trigger resilient: retry on the next macrotask when the overlay is not yet mounted (max 20 × 25ms) instead of dropping the print
- [x] Fix the pre-existing `resolveGrabSalePrintAddress` case-insensitivity bug (mapping table now uses lowercase keys; `"  arya 2 "` resolves correctly)
- [x] Run focused grab-sales tests (26 pass), vitest suite (65 pass), node suite (245 pass), `tsc --noEmit` clean, eslint clean on changed files
- [x] Update TECHNICAL.md and project memory
- [x] Confirm on the user's machine (print preview shows the report, single page)

# Iteration 2 — popup print selector + range-based monthly pages

- [x] API: add validated `start`/`end` date params to `GET /api/grab-sales` (replace month/year when both present; list behavior unchanged)
- [x] lib: add pure `buildGrabSalesDailyRows(entries, start, end)` and `groupGrabSalesDailyRowsByMonth(rows)` helpers with node tests
- [x] GrabSalesHeader: replace the Monthly/Yearly dropdown with a popup selector — Monthly/Annual toggle, Period Covered Start/End date inputs (sensible defaults), Print button; closes on outside click/Escape (implemented in GrabSalesList, where the printer button lives)
- [x] GrabSalesPrintReport: render range-based report, one page per month (`break-before: page`), month sub-heading + daily rows incl. blank days (`0.00`), per-month totals, repeated header, grand total in last month footer
- [x] Wire page/hook to range-based print data (period start/end replaces month/year scope)
- [x] Print CSS: month section pagination styles
- [x] Tests: popup defaults/toggles, daily rows across range with blank-day zeros, leap-year February, per-month totals, API range filtering
- [x] Run focused tests, vitest suite, node suite, `tsc --noEmit`, eslint on changed files
- [x] Update TECHNICAL.md, memory, and the task conversation
- [ ] Confirm on the user's machine (popup selector works; monthly print shows all days; multi-month periods paginate one page per month)

# Iteration 3 — period covered follows the monthly/annual filter

- [x] Period Covered in the print popup always re-derives from the selected list filter: Monthly → first/last day of the selected filter month (e.g. January 2026 → 2026-01-01–2026-01-31); Annual → Jan 1/Dec 31 of the filter year; "All months" → full year
- [x] Filter/type changes reset the period even while the popup is open (render-phase derivation, no lint-violating effect)
- [x] New test: filter change to January re-derives the period and prints with it
- [x] vitest 30/30 focused + full suite pass; node suite 248/248; tsc clean; eslint clean
- [ ] Confirm on the user's machine

# Iteration 4 — Greenhills print address fix

- [x] Root cause: the Greenhills branch belongs to Persiphila Inc, whose employer branch is named "Arya Greenhills"; the map first had no entry, then incorrectly pointed at "GH Mall"
- [x] Fix: `greenhills: "Arya Greenhills"` in `GRAB_SALES_EMPLOYER_BRANCH_BY_BRANCH` in `lib/grab-sales.ts`
- [x] Tests updated: mapping expects "Arya Greenhills"; resolver test covers Greenhills → Arya Greenhills (Persiphila Inc) employer match
- [x] Node suite 248/248; tsc clean; eslint clean
- [ ] Confirm on the user's machine (Greenhills print shows the employer address; if not, verify the employer record's branches value is "GH Mall" and has an address)

# Iteration 5 — Annual period covered uses month pickers

- [x] Annual report type: Period Covered Start/End become `<input type="month">` pickers, defaulting to January/December of the selected filter year
- [x] Month values expand to first/last day (`2026-03` → `2026-03-01`–`2026-03-31`); End picker preserves the start month
- [x] Reversed start/end months disable Print (same rule as Monthly); Monthly keeps full date inputs; filter sync (iteration 3) applies to both
- [x] Tests: annual month defaults, Mar–Jun expansion, reversed range disabled — vitest 32/32, node 248/248, tsc/eslint clean
- [ ] Confirm on the user's machine (Annual popup shows month pickers; Mar–Jun prints four month pages)

# Iteration 6 — Annual month picker width fix

- [x] Popup widened `w-72` → `w-80`; annual month inputs get `min-w-[7.5rem]` so "Month YYYY" fits
- [x] vitest 32/32, tsc/eslint clean
- [ ] Confirm on the user's machine (month pickers fully visible; then verify Mar–Jun prints one page per month)

# Iteration 7 — Mmm YYYY annual selectors + page-break hardening

- [x] Annual popup: Year select (±5 years around the filter year) + Start/End month selects with abbreviated month names (Jan…Dec), expanding to first/last day of the selected year's months
- [x] Removed dead `monthRange` helper; tests updated to select-based UI
- [x] Print CSS: added `page-break-after: always` + `break-inside: avoid-page` on `.grab-sales-print-month-page` for Edge/Chromium page separation
- [x] vitest 32/32, tsc clean, eslint clean
- [ ] Confirm on the user's machine (popup shows Mmm YYYY selectors; annual Mar–Jun prints 4 month pages)

# Iteration 8 — annual period uses the filter year

- [x] Removed the popup's own Year selector; Annual Start/End month selects bind to the list filter's Year (`selectedYear`)
- [x] Filter Year changes re-derive the period via the `filterKey` render-phase sync
- [x] vitest 32/32, tsc clean, eslint clean
- [ ] Confirm on the user's machine
# Iteration 9 — Annual print shows month rows instead of days
- [x] lib: add pure `buildGrabSalesMonthlyRows(entries, start, end)` — one row per calendar month in the range, each carrying that month's entries (zero rows for empty months), with node-testable label "Mmm YYYY"
- [x] GrabSalesPrintReport: annual scope renders one row per month (Month column = "Mmm YYYY" label, totals aggregated from that month's entries); monthly scope keeps the existing daily rows
- [x] Annual header title "Grab Sales Annual Report" and column header "Month" (was "Date")
- [x] Per-month totals footer, page-per-month pagination, grand total in the last footnote all unchanged
- [x] New test: annual Mar–Apr with 3 entries shows one aggregated row per month, no day dates, "Annual Report" title — vitest 33/33, tsc clean, eslint clean

# Iteration 10 — session activity on print + idle pause while the print dialog is open

- [x] lib/sessionIdle: add `recordSessionActivity()` shared helper (writes activity + renewal storage keys)
- [x] SessionIdleController: add a print-dialog pause (beforeprint → afterprint pauses idle expiry and hides the warning)
- [x] useGrabSalesPrint: record session activity before triggering a print so the rolling token renews
- [x] Tests: pause/resume behavior, activity recorded on print, existing suite unchanged
- [x] vitest 74/74, node suite 249 pass / 0 fail (1 window-only skip), tsc clean, eslint clean
- [x] Update TECHNICAL.md and memory
- [ ] Confirm on the user's machine (no logout/network error while printing)

# Iteration 11 - print honours the filtered branch
- [x] Fix GET /api/grab-sales: branch scope was only applied on the month/year path and dropped on the start/end print range path (the print returned every branch's entries, so Annual showed the overall total)
- [x] Apply `where.branch` once before both paths, trimmed; list filtering unchanged
- [x] GrabSalesList: include the branch in the popup `filterKey` (scope|month|year|branch) so a branch change re-derives the period
- [x] Print popup shows the active scope: "Branch: <selected>" or "Branch: All branches"
- [x] Regression test: popup shows the branch, period resets on branch change, print request carries the new scope
- [x] vitest grab-sales 36/36, tsc clean, eslint clean
- [ ] Confirm on the user's machine (Annual print for one branch shows only that branch)
