# Iteration 1
- [x] Keep SSS New employer-scoped and route directly to the existing SSS contribution create experience.
- [x] Keep the Generate Contribution Report heading/subtitle and existing form visible while one-time create intent is consumed; hide the Contribution Reports header/list and do not show the employer-details intermediate screen.
- [x] After successful save, return to the selected-employer `Contribution / SSS` List Card and show the new unpaid report with `Pending` status; retain normal close/cancel behavior and preserve SSS View and Pag-IBIG/PhilHealth behavior.
- [x] Make SSS Contribution List Card columns distribute available width fluidly and adapt to viewport sizes without unnecessary horizontal overflow.
- [x] Verify route/create/save/list behavior, run focused ESLint, `npx tsc --noEmit`, and tests; attempt authenticated browser verification if a session is available. Static checks passed; browser opened the login page, so authenticated create/save interaction could not be exercised.

# Iteration 2

- [x] Change SSS New to navigate to `/reports/contributions/all?provider=sss&employerId=<id>` and use one-time transient navigation state to open the existing Generate Contribution Report form without changing the URL or View behavior.
- [x] On cancel, save-draft exit, or successful report save, clear the transient state and show the selected-employer List Card; refresh its report data after a successful save.
- [x] Clear stale transient state when navigating away or when the selected employer no longer matches; preserve direct URL/List Card and Pag-IBIG/PhilHealth behavior.
- [x] Verify the SSS New route, form/cancel/List Card transitions, and direct URL behavior in the authenticated browser; run focused ESLint, `npx tsc --noEmit`, and tests without creating test report data. Report creation was not submitted to avoid changing live data.

# Iteration 3

- [x] Render the transient SSS New create flow as a standalone page using the existing form, while retaining the exact URL, selected employer, and modal behavior for other SSS workflows.
- [x] Preserve cancel, draft, save, refresh, and normal List Card/View behavior; update directly related documentation.
- [x] Verify New, cancel, direct URL, View, and legacy SSS routes in the authenticated browser; run focused ESLint, TypeScript, tests, and whitespace checks without creating live report data.
- [x] Audit contribution routes and references for possible orphaned pages; do not delete any candidate until the user approves.

# Iteration 4

- [x] Apply a global full-width, left-aligned sizing policy to authenticated page-level card surfaces without changing internal grid layouts or bounded dialogs.
- [x] Add the page-card sizing convention to `.clinerules` and update directly related technical documentation and project memory.
- [x] Validate representative page-root sizing at desktop and mobile widths; run the Next.js build, TypeScript, tests, and whitespace checks.

# Iteration 5

- [x] In transient direct-New mode, add the `Contribution / New` breadcrumb, retain the current heading/subtitle, and omit only its circular BackButton.
- [x] Remove the nested report-panel surface from the New form/loading state while preserving content spacing, footer actions, and all existing form behavior.
- [x] Update technical documentation and project memory; pass focused lint, TypeScript, tests, and build. Attempt authenticated route verification; it redirected to the expired-session login.

# Iteration 6

- [x] Remove the gray background from direct-New mode and present its heading/subtitle and form/rest in separate cards, including appropriate Suspense/loading states.
- [x] Preserve the breadcrumb, selected employer, form actions, and all non-direct SSS flows; update technical documentation and project memory.
- [x] Pass focused ESLint, TypeScript, all tests, and build. Authenticated browser verification was unavailable because the shared page remained on the expired-session login.

# Iteration 7

- [x] Remove the nested page-level heading/form panels in direct-New mode and use the AppShell page card directly; reduce large-screen padding.
- [x] Preserve the breadcrumb, header text, internal employee-entry structure, form actions, and all other SSS flows; update technical documentation and project memory.
- [x] Pass focused ESLint, TypeScript, all tests, and build. Authenticated browser verification was unavailable because the shared page remained on the expired-session login.

# Iteration 8

- [x] Match the Contribution / SSS reference with separate full-width white cards for the direct-New heading and form/footer.
- [x] Preserve the page width, reduced inset, no gray background, current breadcrumb, internal employee-entry structure, and all report behavior; update technical documentation and project memory.
- [x] Pass focused ESLint, TypeScript, all tests, and build. Authenticated browser verification was unavailable because the shared page remained on the expired-session login.

# Iteration 9

- [x] Verify the authenticated SSS New route at `/reports/contributions/all?provider=sss&employerId=2`; visually confirm its breadcrumb, separate full-width cards, and selected employer without submitting the form.

# Iteration 10

- [x] Remove duplicate direct-New padding from its root and Suspense fallback so the route wrapper controls the outer-to-inner card spacing; keep other SSS layouts unchanged.
- [x] Update technical documentation and project memory; preserve cards, breadcrumb, form, and behavior.
- [x] Run focused ESLint, TypeScript, tests, and build; visually recheck outer-to-inner spacing in the authenticated browser without submitting the form.

# Iteration 11

- [x] Apply the Contribution / SSS page-card header style to Purchasing pages and add breadcrumbs to Purchasing subpages.
- [x] Replace circular BackButtons on Purchasing subpages with the breadcrumb trail; preserve existing Purchasing workspaces and responsive layouts.
- [x] Update technical documentation and project memory; verify all Purchasing routes, build, and tests.

# Iteration 12

- [x] Add a shared 3-second auto-dismiss mechanism for success and informational notices across app pages.
- [x] Apply it to current notice banners/toasts while preserving existing error, modal-confirmation, and incoming-chat behavior.
- [x] Add focused timer coverage; run lint, TypeScript, tests, and build; verify notice dismissal behavior.

# Iteration 13

- [x] Switch the shared Stockroom/Commissary summary-card grid to three columns at `lg` (1024px), preserving its existing smaller-screen layout.
- [x] Document the summary-card breakpoints in `TECHNICAL.md` and project memory.
- [x] Verify the three-card layout at a 1024px square viewport and run focused lint/type checks.

# Iteration 14

- [x] Show the category count alone; adapt the shared inventory table to hide Category below `xl` and show only Product and Status on mobile, with eligible product names opening Update Stock.
- [x] Collapse mobile filters behind a magnifying-glass toggle beside a flexible Add Product button; preserve desktop behavior.
- [x] Update technical documentation and project memory; visually verify Stockroom and Commissary on mobile and desktop, then run focused lint and TypeScript checks.

# Iteration 15

- [x] Make the circular chat launcher draggable with pointer/touch input, clamp it inside the viewport, and suppress accidental open after dragging; reset position on reload and leave panel/toast anchored.
- [x] Document launcher drag behavior in `TECHNICAL.md` and project memory.
- [x] Verify drag, click-to-open, viewport bounds, anchored panel, and reload reset; run focused lint and TypeScript checks.

# Iteration 16

- [x] Default Applicable Month/Year to the previous calendar month/year only for a fresh direct SSS Contribution New form; preserve other flows and draft/edit values.
- [x] Remove the fixed one-hour JWT lifetime and implement a server-validated rolling five-minute idle session renewed only by real user interaction across authenticated tabs.
- [x] Show the one-minute warning at four minutes idle, reset/dismiss it on activity or `Stay signed in`, and use the existing logout flow at five minutes.
- [x] Add focused tests for previous-month/year defaults and idle-session renewal, expiration, and activity behavior; update technical documentation and project memory.
- [x] Run focused ESLint, TypeScript, relevant tests, and a production build; verify behavior in the authenticated browser if available.

# Iteration 17

- [x] Add shared whole-case-to-piece conversion and validation; persist initial stock, stock updates, and delivery quantities in base pieces.
- [x] Add case/piece entry controls for initial stock, stock updates, and delivery creation/editing; display stock in pieces plus case breakdown.
- [x] Add focused conversion, validation, and delivery-total tests; update technical documentation and project memory.
- [x] Run focused tests, ESLint, and TypeScript checks; attempt browser verification. The shared session expired and redirected before forms could be checked; no live records were created.

# Iteration 18

- [x] Preserve the SSS New create intent across refresh while clearing it on save, cancel, or navigation away; show `Contribution / SSS / New`.
- [x] Show `Contribution / SSS / View` in the SSS saved-report dialog and change Add/Edit Payment's Admin action icon to banknotes.
- [x] Add focused persistence and UI/action coverage; update technical documentation and project memory.
- [x] Run relevant tests, ESLint, and TypeScript. Browser verification was attempted but the app remained at `LOADING PROFILE...` with report API requests aborted, so the authenticated list/View/New/refresh transitions could not be exercised; no live reports were created.

# Iteration 19

- [x] In new SSS Contribution reports, keep Applicable Month choices visible but gray out/disable months with an existing report for the selected employer and year, regardless of payment status; recompute when the year or report data changes.
- [x] Preserve the existing Loan and edit-report period behavior; ensure a duplicate period cannot be saved if report data changes after the options load.
- [x] If the previous-month default is disabled, clear the selection and require the user to choose an enabled month; do not silently select another period.
- [x] Add focused coverage for occupied months, employer/year scoping, changing year, and edit behavior; update directly related documentation.
- [x] Run focused tests, ESLint, and TypeScript; verify available month choices in component tests without creating a live report.

# Iteration 20

- [x] Add a Status column to the SSS Payments card and show only fully paid reports (`amountPaid >= amountDue`); exclude partial and pending reports.
- [x] Preserve the desktop provider sidebar and make SSS, PagIBIG, and PhilHealth equal square buttons in one row when the layout stacks above the payments card.
- [x] Keep New/View action controls contained within each provider button card.
- [x] Use the existing full-width stacked buttons on narrow phones; keep action menus collapsed by default.
- [x] Add focused payment-filter and responsive interaction coverage; update directly related documentation and validate.
- Clarification received: narrow phones use the existing full-width stacked buttons, with action menus collapsed by default.

# Iteration 21 (initial approach; overlay behavior superseded by Iteration 22)

- [x] Replace square provider tiles with regular rectangular buttons, with labels left-aligned and chevrons at the right; preserve responsive breakpoints.
- [x] Implement the initial in-flow New/View menu and Employer picker behavior; the final overlay behavior is tracked in Iteration 22.
- [x] Preserve employer selection/callbacks, loading/error/empty states, keyboard behavior, outside-click dismissal, existing SSS navigation, and the shared Loans launcher.
- [x] Add focused tests, update technical documentation and memory, then run component tests, TypeScript, ESLint, diff checks, and responsive browser verification.

# Iteration 22

- [x] Keep the Employer selector dropdown and provider New/View menus as downward-opening overlays that do not resize the launcher or surrounding layout.
- [x] Bound each overlay to its trigger/column, keep Employer options scrollable and keyboard-accessible, and preserve the existing Loans selector, employer state, SSS navigation, and responsive button layout.
- [x] Update interaction tests and documentation; validate tests, TypeScript, ESLint, diff checks, and responsive browser behavior.

# Iteration 23

- [x] Hide the SSS Status column below `sm` and show the Paid badge beneath each period; retain the Status column at `sm` and above.
- [x] Keep other providers and mobile Payment Date visibility unchanged; update focused tests and contribution documentation.
- [x] Validate component tests, TypeScript, ESLint, scoped whitespace checks, and the shared mobile browser view.

# Iteration 24

- [x] Remove the Paid status background and pill padding in both mobile and desktop layouts; retain green status text.
- [x] Update focused tests and validate component tests, TypeScript, ESLint, and scoped diff checks.

# Iteration 25

- [x] In SSS all-reports mode, make the Status and Year filters fit as two fluid columns on mobile; preserve existing sizing above `sm`.
- [x] Rename SSS filter labels to Status and Year, and each “All …” option to All; preserve filter values and other providers.
- [x] Add focused tests, update technical documentation and memory, then validate responsive browser layout, component tests, TypeScript, ESLint, and scoped diff checks.
