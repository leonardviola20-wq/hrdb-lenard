---
title: Direct SSS Contribution Report Creation
lane: todo
created: 2026-11-23T00:00:00+08:00
updated: 2026-11-23T00:00:00+08:00
description: Make the Contribution Page SSS New action open the existing Generate Contribution Report experience directly without showing the Contribution Reports/employer-details page first.
---

## Conversation
### user

Remove the background color for the status, just color the font.

### agent
Removed the Paid status pill background and padding in both mobile and desktop layouts; the status remains green text. Browser verification confirmed a transparent background and green text color at 390px and 1280px.

All 37 component tests, TypeScript, ESLint, and scoped whitespace checks passed.

### user

Plan refinement: In the SSS contribution page, use a breadcrumb that identifies the current context when viewing a saved report or creating a new report. Refreshing during new report creation should stay on that create page rather than return to the SSS list.

### agent

The current List Card breadcrumb is `Contribution / SSS`. The create flow currently uses a one-time `sessionStorage` intent; consuming it removes the persisted marker, so a browser refresh reconstructs the route in list mode. Saved-report View is currently a dialog on the Contribution / SSS List Card.

Proposed plan:

- Keep the existing route/URL behavior and selected employer.
- Make the tab-scoped create intent survive refresh and keep rendering the create form until save, cancel, or explicit exit. Clear the intent on those exits and when navigating away so it does not unexpectedly reopen later. Preserve draft autosave/resume behavior.
- Use the breadcrumb hierarchy `Contribution / SSS / New` while creating, and `Contribution / SSS / View` while viewing a saved report; retain `Contribution / SSS` for the list. Keep the existing View dialog behavior.
- Add focused coverage for create-mode persistence/cleanup and breadcrumb state; validate list, View, create, and refresh behavior without submitting live reports.

Please confirm whether `View` is the breadcrumb label you want, or whether the final crumb should identify the report period (for example, `November 2026`).

### user
Use `View` as the final breadcrumb label for a saved SSS contribution report.

### agent

Plan confirmed: retain the selected employer and existing URL behavior; keep create mode active after a browser refresh by preserving its tab-scoped intent until save, cancel, or explicit exit, and clear it when leaving the flow. Preserve draft autosave/resume behavior. Breadcrumbs will be `Contribution / SSS` for the list, `Contribution / SSS / New` for report creation, and `Contribution / SSS / View` while a saved report is being viewed. Keep the existing View dialog behavior. Add focused tests and verify refresh/mode transitions without creating a live report.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

Plan refinement: make the chat bubble movable.

### agent

Proposed plan: make the circular chat launcher draggable with mouse and touch input, clamp it inside the viewport, and preserve its existing click-to-open behavior without opening chat after a drag. By default, move only the launcher; keep the chat panel and incoming-message toast anchored as they are.

Please confirm whether the dropped position should reset on reload or be remembered, and whether the open chat panel should remain anchored or follow the launcher.

### user
Reset the launcher to its default position on reload, and keep the open chat panel anchored.

### agent

Plan confirmed: make the circular chat launcher draggable with mouse/touch and keep it within viewport bounds. Preserve its existing click-to-open behavior, suppressing the click when a drag occurs. The launcher resets to its default position after reload; do not persist coordinates. Keep the open chat panel and incoming-message toast anchored at their current positions. No code or TODO changes made during planning.

Waiting for `todo` and `implement`.

### user
Plan refinement: rename `Categories / Sub-categories` to `Categories` only; hide the Category table column on a square screen; on mobile, hide the plus buttons, let the product name open the stock-update popup, and show only Product and Status.

### agent

Proposed plan for the shared Stockroom/Commissary workspace:

- Change the summary metric to a `Categories` label and show the category count alone, removing the sub-category count.
- Keep the Category table column on wide screens (`xl` and up); hide it at the previously agreed square-screen size (`lg`, 1024px) and narrower.
- On mobile (below `sm`), show only the Product and Status columns, hide the stock-update plus and other table columns, and make eligible product names open the existing Update Stock dialog. Keep non-stock-managed/catalog-only product names non-actionable.
- Apply the responsive behavior to both Stockroom and Commissary.

Please confirm whether the Categories metric should show the category count alone, and whether mobile Edit/Delete actions should be hidden as requested or preserved in a compact menu in the Product cell.

### user
Use the category count only, and hide Edit/Delete on mobile.

### agent

Plan confirmed for both Stockroom and Commissary:

- The summary card label becomes `Categories`; its value shows only the category count.
- Keep the Category table column at `xl` and wider; hide it below `xl`, including the 1024px square-screen layout.
- Below `sm`, show only Product and Status. Hide the stock-update plus, Category, Stock, Reorder, and Action columns; mobile Edit/Delete actions are intentionally unavailable.
- On mobile, eligible stock-managed products with an assigned location open the existing Update Stock dialog when their name is pressed. Catalog-only or otherwise ineligible products remain non-actionable.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

### user
Plan review: how does inactivity work?

### agent

The planned timeout is based on user interaction in the authenticated app, not on whether the browser is making background network requests:

- Keyboard, pointer/mouse, touch, or scrolling activity resets the five-minute idle countdown.
- After four minutes without activity, show a warning with `Stay signed in`. Clicking it resets the countdown; any other recognized activity also resets it and dismisses the warning.
- If no activity occurs by five minutes, log out through the existing AppShell/Sidebar logout flow and go to the login page.
- This applies across authenticated pages, not only the contribution form. The warning is intended to give time to continue; it does not itself guarantee that an incomplete report draft has been saved.

The plan does not yet specify whether the countdown is shared across browser tabs. Without cross-tab coordination, activity in one tab would not reset another tab's timer. Also, `Stay signed in` is currently planned to reset the client-side timer; server-session renewal is not specified.

### user
Five-minute idle timer for the program itself.

### agent

Interpret this as one app-wide inactivity policy, shared across authenticated pages and tabs: activity in any authenticated tab keeps the app active and resets the common five-minute countdown. The four-minute warning and five-minute logout apply to the program, not individually to the page or tab. `Stay signed in` resets the app-wide countdown. Server-side session renewal remains outside this plan unless required by the existing authentication flow.

### user
Currently we have 1 hour, whether idle or not the app auto logs out any user? Let's remove that.

### agent

Verified: `app/api/login/route.ts` signs the JWT with `expiresIn: "1h"`. `proxy.ts` rejects an expired token and redirects to login. This is a fixed one-hour lifetime from sign-in; user activity does not extend it. The token cookie has no separate `maxAge`, so the JWT expiration is the one-hour cutoff.

Plan refinement: remove the fixed one-hour maximum and make the already planned five-minute inactivity policy the session expiration rule, consistently across authenticated pages and tabs. A secure implementation should renew the server-validated session on actual user activity, rather than leave a non-expiring token after removing the one-hour limit. Background polling/network requests should not count as activity. The prior plan's four-minute warning and `Stay signed in` behavior remain.

### user
Use the rolling five-minute idle expiry.

### agent

Plan confirmed: remove the absolute one-hour JWT lifetime. Replace it with a rolling five-minute idle session enforced by the server, renewed by genuine user interaction in any authenticated app tab. Background polling/network requests do not renew it. At four minutes idle, show the one-minute `Stay signed in` warning; at five minutes idle, the server rejects the expired session and the app logs the user out through the existing flow. The previous-month default for the direct SSS Contribution New page remains part of this task. No code or TODO changes made; waiting for `todo` and `implement`.

### user
Plan follow-up: so when the user continues the activity, the timer resets?

### agent

Yes. Each recognized user interaction resets the five-minute idle countdown and renews the rolling server-validated session. This works from any authenticated tab. If the warning is already showing, interaction dismisses it and starts a fresh five-minute countdown. If the session has already expired at five minutes, the user must sign in again.

### user
Additional refinement: on mobile, hide the search filters; add a magnifying-glass icon beside Add Product to show the filters, and let Add Product stretch so both controls fit horizontally on one row.

### agent

Plan refinement for both Stockroom and Commissary: below `sm`, keep Add Product and a compact magnifying-glass toggle on one row, with Add Product filling the remaining width. Hide the search, category, sub-category, status, and Commissary location filters initially; pressing the toggle reveals the existing applicable filters in a panel below that row. Keep the existing desktop toolbar and filter behavior unchanged.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

### user

Plan refinement: instead of opening the Generate Contribution Report form as a pop-up, open it as a separate page with the heading “Generate Contribution Report” and subtitle “Build the report first. Payment details are recorded after payment.”

### agent
Plan: retain the exact `/reports/contributions/all?provider=sss&employerId=<id>` URL and existing transient New intent. For that New flow only, render the existing SSS report editor as full-page content beneath the Generate Contribution Report page header, rather than inside the modal/dialog shell. Reuse its current fields, employee-entry editor, preview, draft autosave, footer actions, validation, and save handlers. Cancel or successful save should continue returning to the selected-employer List Card; successful save should still refresh that list. Ordinary direct visits and SSS View must remain List Card mode, and other SSS create/edit/report workflows should keep their current modal behavior. Validate that the New page has no dialog/backdrop, retains the selected employer and heading/subtitle, and returns correctly on Cancel; also recheck direct URL/View and run focused lint, TypeScript, and tests without creating live report data. No implementation or TODO changes made in this planning phase.

### user
Create a task and todo named `11232026_reports.md`, then plan this change: From the Contribution Page, after choosing an employer and opening SSS > New, do not show the intermediate Contribution Reports page headed with the employer name and SSS number. Open the existing Generate Contribution Report experience directly, with the subtitle “Build the report first. Payment details are recorded after payment.” Reuse the existing report form and retain the chosen employer.

### agent
Plan: keep the existing employer selection and SSS New action, but have New lead directly into the existing contribution creation experience rather than the all-reports/employer-details view. Reuse the existing SSS report form, title/subtitle, draft workflow, and save/API validation; do not create another form or endpoint. Preserve the SSS View destination and Pag-IBIG/PhilHealth actions. Investigate the route-intent/query cleanup and page rendering together so the direct-create state stays coherent while the form is open and does not fall back to the unwanted reports heading. Validate the route behavior and run focused lint, TypeScript, and tests; exercise browser behavior if an authenticated session is available. No application code has been changed in this planning phase.

### user
### agent
Plan decision: keep the selected-employer SSS New action targeting `/reports/sss?kind=CONTRIBUTION&employerId=<id>&reportAction=create` and reuse the route's existing `openCreate()` and `CreateReportModal`. Remove the unwanted intermediate experience by keeping this route in a stable create-only presentation while the create form is open: show the requested Generate Contribution Report heading/subtitle and hide the Contribution Reports employer/list content. Ensure clearing the one-time `reportAction` query parameter does not switch the page back underneath the open form; return to normal SSS reports presentation when the create flow is closed or completed. Preserve SSS View and Pag-IBIG/PhilHealth actions, form/API behavior, and selected employer. Checklist is in `todo_11232026_reports.md`. No application code was changed during planning.

### user
### user
Additional plan: After successfully saving a new contribution report, show it on the `Contribution / SSS` page as a row in the List Card with status `Pending`. On `Contribution / SSS`, adjust the List Card columns to distribute available space evenly and adapt automatically to screen widths.

### agent
Additional planning decision: after a successful save from the direct-create flow, return to the selected-employer SSS Contribution all-reports view so the newly saved report is immediately visible in the `Contribution / SSS` list card. Its unpaid initial state should display `Pending` (aligning the list status treatment for this flow). Refine the SSS contribution report list layout to distribute columns fluidly across the available width and adapt responsively, without forcing unnecessary horizontal overflow or hiding essential data. Retain sensible compact-screen behavior and keep the Pag-IBIG/PhilHealth lists unchanged. Reuse the existing save and list refresh behavior. No application code has been changed in this planning phase.

### user

### agent
Implemented the direct SSS contribution flow and List Card refinements. The create heading/form now remain active after the one-time URL intent is cleared; cancel returns to regular SSS reports, while a successful new contribution navigates to the selected-employer `Contribution / SSS` list. New unpaid rows display `Pending`, including the mobile compact layout. SSS list columns now use equal fluid tracks and the status filter calls unpaid reports Pending; other provider lists remain unchanged.

Validation passed: focused ESLint, `npx tsc --noEmit`, `npm test` (217 passed), and `git diff --check`. Browser verification was attempted at the local app, which redirected to Login; no authenticated browser session was available for create/save interaction.

### user

### agent
Clarification needed before changing the route: `/reports/contributions/all?provider=sss&employerId=2` currently renders the List Card, while the earlier requirement says a successful save should land on that same URL showing the List Card. To show the Generate Contribution Report form at that exact URL only when arriving from **New**, the app needs transient navigation state; alternatively, the URL needs an explicit create marker. Which behavior and Kanban phase should I use?

### user
Use the exact URL with transient New-navigation state, and implement it.

### agent
Implementation decision: keep `/reports/contributions/all?provider=sss&employerId=<id>` as the normal List Card/View URL, but set a one-time client-only intent before SSS **New** navigates there. That intent opens the existing Generate Contribution Report form at the same URL. Cancel, save-draft, or successful report save clears the intent and returns to the selected-employer List Card; a successful save refreshes the already-mounted list. Direct visits and SSS **View** continue to show the List Card. The intent is cleared when leaving the report-list route.

### user
### agent

Implemented the refined SSS New flow using the exact `/reports/contributions/all?provider=sss&employerId=<id>` URL. New sets a one-time session intent; the existing Generate Contribution Report form opens with the selected employer while the List Card, toolbar, and employer details remain hidden. Cancel and save exits clear the intent and return to the List Card, and the SSS records-updated event refreshes list data after report creation. Direct visits and View retain List Card behavior. Stale intents are cleared when leaving the route or when the employer does not match. Updated `TECHNICAL.md` and project memory.

Authenticated browser verification confirmed New's exact href and URL, selected employer, hidden list toolbar, cancel return, Pending list row, and direct-URL List Card behavior. Focused ESLint, `npx tsc --noEmit`, and all 217 tests passed. No report was submitted to avoid mutating live data. Scoped `git diff --check` passed; the repository-wide check still reports pre-existing trailing whitespace in generated Prisma client files.

### user
### agent

Browser history verification also confirmed that leaving the create route and returning to the same URL with Back/Forward shows the List Card rather than reopening the form.

### user
implement

### user
Plan refinement: Employer Selector — I like the old one that doesn't extend the card, just opens downwards.

### user
Apply the same behavior for the button cards.

### agent
Implemented downward-opening overlays for both the Contribution Page Employer picker and the provider New/View menus; neither overlay resizes the launcher or surrounding layout. The employer options remain bounded and scrollable, keyboard navigation/selection and Escape/outside dismissal are supported, and the Loans launcher retains its native selector. Provider buttons are regular rectangles with left-aligned labels and right-side chevrons at the preserved responsive breakpoints.

Validation passed: all 37 component tests, TypeScript, ESLint, and scoped `git diff --check`. Browser checks at 1280px, 900px, and 390px confirmed the desktop sidebar, three-button tablet row, mobile stack, and unchanged launcher-card heights when either overlay opens. The browser test did not create or modify any reports.

### user

verify the routes after then delete any orphaned pages
audit it first then ask me first before deleting

### user
check on sss route for now

### agent

SSS route audit confirms there is no orphaned SSS page. `/reports/sss` is still used by the Reports > Loan navigation and by SSS contribution payment/edit/delete actions; its normal contribution mode also retains the existing report toolbar and create workflow. `/reports/contributions/all` is used by SSS New and View. `/reports/contributions/sss` remains a documented compatibility redirect to the Contribution Page. No SSS pages were deleted. The unlinked PagIBIG route candidates remain untouched pending your direction.

### user
plan

## Generate Contribution Report
Build the report first. Payment details are recorded after payment.

Open this as a separate page, not as a popup.

### agent
Plan: SSS New should keep its exact `/reports/contributions/all?provider=sss&employerId=<id>` URL and transient navigation intent, but render the existing contribution editor directly in the page beneath the requested heading and subtitle. Reuse the current fields, employee-entry editor, preview, draft autosave, footer actions, validation, and save handlers. Preserve Cancel/save return to the List Card, successful-save refresh, and normal direct-URL/View List Card behavior; leave other SSS workflows modal-based. The current implementation and browser verification already match this plan, so no code or TODO changes are needed for this repeated request.

### user

### agent

Implemented standalone full-page SSS contribution creation for the transient New intent at the existing `/reports/contributions/all?provider=sss&employerId=<id>` URL. The editor, preview, draft autosave, footer actions, validation, and save handlers are reused. Other SSS workflows remain modal-based. Updated `TECHNICAL.md` and project memory.

Focused ESLint, `npx tsc --noEmit`, all 217 tests, and scoped whitespace checks passed. Browser verification confirmed the New URL, heading/subtitle, selected employer, no dialog, cancel return, Pending List Card, direct URL and View behavior, SSS contribution/loan routes, and the legacy contribution redirect. No report was submitted to avoid changing live data.

Route audit: no SSS/contribution page became orphaned. The documented `/reports/contributions/{sss,pagibig,philhealth}` routes are compatibility redirects, and `/reports/sss` remains active for SSS loan and report-action flows. `/reports/pagibig/loans` and `/reports/pagibig/payments` have no in-repository inbound page links and may be cleanup candidates; neither was deleted. Awaiting user approval before any deletion.

### user
implement

### agent

Confirmed the requested standalone SSS New page is already implemented in `components/SssReportsPage.tsx` and Iteration 3 is complete. It reuses the existing editor outside the dialog shell, keeps the exact URL and selected employer, and preserves List Card behavior on Cancel, direct visits, and View. No additional code changes were needed.

### user
its popup (see image)
http://localhost:3000/reports/contributions/all?provider=sss&employerId=2

### agent

I reopened the exact URL, entered SSS > New, and verified the current page shows the requested header and form with zero dialogs; Cancel returns to the List Card. The attached image appears to show a stale page bundle/state. Refresh the existing browser tab and reopen **New**; no further code change was required.

### user
Globally use all available space for page-level cards rather than centering them. Apply this to existing authenticated pages, add the convention to `.clinerules`, and preserve responsive grids and bounded dialogs. I approve the shared AppShell CSS architecture.

### agent

Implemented a shared AppShell width policy in `app/globals.css`: authenticated page roots and directly constrained page wrappers use the available width without centering or `max-w-*` caps. Responsive grid tracks are unchanged; dialog/alertdialog surfaces and fixed notices keep their deliberate widths. Updated `.clinerules`, `TECHNICAL.md`, and project memory with the convention.

Validation passed: `npx tsc --noEmit`, all 217 tests, and `npx next build` (with existing generated-Prisma filesystem tracing warnings). A responsive browser fixture measured 1408px page width with two 696px grid columns on desktop, and 358px width with one column on mobile; neither viewport overflowed, and dialog/fixed-notice caps remained intact. The authenticated route itself redirected to Login because the browser session had expired. `npm run build` initially hit an EPERM during Prisma client generation; the direct Next.js build succeeded. The whitespace check found no trailing whitespace in changed lines; `.clinerules` has pre-existing trailing whitespace on lines 14 and 17, left untouched.

### user
Can you check if the “Generate Contribution Report” page is in a card inside a card?

### agent

Confirmed: the shared AppShell `.app-page-card` is the outer card, and the Generate Contribution Report form is rendered inside a second `.benefit-report-panel` card. The page container itself is only a padded, gray-background wrapper; the heading has a bottom border, not a separate card surface. No code changes were made for this check.

### user
Plan refinement for Contribution / New: remove the form from `benefit-report-panel` so the AppShell card is the only card; remove the circular BackButton; use the Contribution / SSS style while retaining the current “Generate Contribution Report” heading and “Build the report first. Payment details are recorded after payment.” subtitle.

### user
Use the `Contribution / New` breadcrumb above the current heading.

### agent

Plan (architecture approved; no implementation started):

- **Component scope:** `components/SssReportsPage.tsx` owns the SSS reports route presentation; change only the transient direct-New mode.
- **Modular bloat checklist:** new hooks — No; subcomponents — No; types/helpers — No.
- Add a `Contribution / New` breadcrumb above the existing `PageHeader`, matching the Contribution / SSS breadcrumb style. The Contribution link returns to the selected employer's Contribution page; New is the current item.
- Keep the exact existing heading and subtitle. Omit the circular BackButton only in direct-New mode; leave other SSS report headers and flows unchanged.
- Remove the `benefit-report-panel` surface around the direct-New form while retaining its responsive spacing/padding and footer actions. The shared AppShell `.app-page-card` is the only card surface around this page. Preserve cancel/save behavior, the exact New URL, and normal List Card/View behavior.
- Implementation targets: `components/SssReportsPage.tsx`, `TECHNICAL.md`, and `.agentkanban/memory.md`. No shared `PageHeader` or `BackButton` changes are planned.

Waiting for the `implement` command before changing application code.

### user
implement

### agent

Implemented the approved Contribution / New refinement in `components/SssReportsPage.tsx`. The direct-New view now shows a `Contribution / New` breadcrumb above the existing Generate Contribution Report heading/subtitle, with the Contribution link returning to the selected employer's Contribution page. Its circular header BackButton is omitted only in direct-New mode. The form and loading state no longer render an inner report-card surface; the shared AppShell card is the only outer card. Form spacing, footer actions, save/cancel behavior, URL, normal List Card/View behavior, and other SSS flows remain unchanged. Updated `TECHNICAL.md` and project memory.

Validation passed: focused ESLint, `npx tsc --noEmit`, all 217 tests, and `npx next build` (with existing generated-Prisma filesystem tracing warnings). Navigating to the route in the shared browser redirected to `/login?reason=session-expired`, so authenticated visual verification was unavailable. No report was created.

### user
follow-up refinement
remove the gray colore
- create a card for this
 # Generate Contribution Report
 Build the report first. Payment details are recorded after payment.

and a card separate card for the rest

### agent

Plan refinement for the direct SSS Contribution / New view:

- **Component scope:** `components/SssReportsPage.tsx` owns this route's report presentation; adjust only the transient direct-New layout.
- **Modular bloat checklist:** New hooks — No. New subcomponents — No. New types/helpers — No. Keep shared `PageHeader` unchanged.
- Remove the gray page background only in direct-New mode, including its Suspense loading fallback; keep other SSS report views unchanged.
- Keep the `Contribution / New` breadcrumb above two distinct white cards: one for the existing Generate Contribution Report heading/subtitle, and one for the rest of the form (including its existing footer actions/loading state). Reuse the established `benefit-report-header` and `benefit-report-panel` card styling.
- Preserve the selected employer, current heading/subtitle, form and save/cancel behavior, exact URL, and normal List Card/View behavior.
- **Proposed files:** `components/SssReportsPage.tsx`, `TECHNICAL.md`, `.agentkanban/memory.md`, and the corresponding TODO/task records. No global styling or other SSS flows need changes.

Waiting for approval of this layout plan; implementation also requires the `implement` command.

### user
Approved the plan and implement now.

### agent

Implemented the direct-New refinement in `components/SssReportsPage.tsx`: the gray page background and Suspense fallback are removed only in direct-New mode. The `Contribution / New` breadcrumb remains above two separate white cards—one for the existing heading/subtitle and another for the form, footer actions, and loading state. Other SSS views and flows are unchanged. Updated `TECHNICAL.md` and `.agentkanban/memory.md`.

Validation passed: focused ESLint, `npx tsc --noEmit`, all 217 tests, and `npx next build`. The build reports six existing generated-Prisma dynamic filesystem tracing warnings. The shared browser remains on `/login?reason=session-expired`, so authenticated visual verification was unavailable. No contribution report was submitted.

### user
is it still inside the panel? if it is remove it inside the panel, just use the page card
the space is wide see image

### agent

Yes. The screenshot shows two added page-level panels inside the shared AppShell page card: `benefit-report-header` around the heading and `benefit-report-panel` around the form. Plan for this refinement:

- **Component scope:** `components/SssReportsPage.tsx` owns the SSS report route presentation; adjust only the transient direct-New layout.
- **Modular bloat checklist:** New hooks — No. New subcomponents — No. New types/helpers — No. Keep shared `PageHeader` unchanged.
- Remove both page-level panel wrappers in direct-New mode so the breadcrumb, heading/subtitle, and form use the AppShell page card directly; retain the employee-entry table's own structural framing.
- Reduce the direct-New page's large-screen outer padding to better use the available width. Keep its breadcrumb, transparent background, selected employer, form/footer actions, and other SSS flows unchanged.
- **Proposed files:** `components/SssReportsPage.tsx`, `TECHNICAL.md`, `.agentkanban/memory.md`, and the corresponding TODO/task records. No shared styles or other routes need changes.

### user
Approved and implement; reduce large-screen padding.

### agent

Removed the direct-New heading and form card wrappers from `components/SssReportsPage.tsx`, so the content now uses the AppShell page card directly. Reduced the direct-New page inset at large widths while preserving the breadcrumb, plain heading, form footer, internal employee-entry framing, transparent background, and other SSS flows. Updated `TECHNICAL.md` and `.agentkanban/memory.md`.

Focused ESLint, `npx tsc --noEmit`, all 217 tests, and `npx next build` passed. The build reports six existing generated-Prisma filesystem tracing warnings. Authenticated visual verification remains unavailable because the shared browser is on the expired-session login. No report was created.

### user
see image one copy this style and apply it on the 2nd page

### agent

Plan refinement for the Generate Contribution Report page, matching the Contribution / SSS screenshot:

- **Component scope:** `components/SssReportsPage.tsx` owns the SSS reports route presentation; adjust only the transient direct-New view.
- **Modular bloat checklist:** New hooks — No. New subcomponents — No. New types/helpers — No. Keep shared `PageHeader` and global CSS unchanged.
- Match the reference page's breadcrumb and full-width card styling: place the existing heading/subtitle in a white, bordered, rounded, lightly shadowed header card, and place the existing form/footer in a separate card with the same style.
- Keep both cards left-aligned and full-width inside the AppShell page card; preserve the current reduced page inset, no gray background, selected employer, internal employee-entry structure, and all form actions.
- Leave the Contribution / SSS page and other report flows unchanged.
- **Proposed files:** `components/SssReportsPage.tsx`, `TECHNICAL.md`, `.agentkanban/memory.md`, and the corresponding TODO/task records.

Waiting for approval of this visual plan; implementation also requires explicit go-ahead.

### user
Approved and implement now.

### agent

Applied the Contribution / SSS card styling to the direct-New page in `components/SssReportsPage.tsx`: the heading/subtitle and the form/footer now sit in separate full-width white cards with rounded borders and subtle shadows inside the AppShell card. The reduced page inset, breadcrumb, transparent background, selected employer, internal employee-entry structure, and report behavior are preserved. Updated `TECHNICAL.md` and `.agentkanban/memory.md`.

Focused ESLint, `npx tsc --noEmit`, all 217 tests, and `npx next build` passed. The build reports six existing generated-Prisma filesystem tracing warnings. Authenticated browser verification was unavailable because the shared page remains on the expired-session login. No report was created.

### user
check it visually now

### agent

Authenticated visual verification completed in the shared browser. I selected Basirat OPC, opened **SSS > New**, and confirmed the route `/reports/contributions/all?provider=sss&employerId=2`. The page shows the `Contribution / New` breadcrumb, the heading and form in separate full-width white cards with matching rounded borders and shadows, and the selected employer. No gray page background or dialog is present. I did not submit the form or create a report.

### user
compare it with the attached image the space between the outer card and inner card is not the same

### agent

Comparison found the cause in the direct-New route nesting: `/reports/contributions/all` already supplies `p-4 sm:p-6` on its `<main>` (24px at desktop), while `SssReportsPage` adds another direct-New inset (`lg:p-4`, 16px). Together they produce a 40px gap rather than the reference page's 24px. The Suspense fallback also adds its own padding.

Plan:

- **Component scope:** `components/SssReportsPage.tsx` owns the SSS report route presentation; adjust only direct-New padding.
- **Modular bloat checklist:** New hooks — No. New subcomponents — No. New types/helpers — No.
- Remove the extra direct-New root and Suspense-fallback padding so both inherit the route's existing responsive `p-4 sm:p-6` spacing, matching Contribution / SSS. Preserve the reference-matched cards, breadcrumb, gray-free direct-New styling, and all other routes.
- **Proposed files:** `components/SssReportsPage.tsx`, `TECHNICAL.md`, `.agentkanban/memory.md`, and task/TODO records. No shared CSS changes.

Waiting for approval and explicit implementation go-ahead.

### user

Approved; implement.

### agent

Removed the extra direct-New padding from the page root and Suspense fallback, leaving `/reports/contributions/all`'s responsive `p-4 sm:p-6` as the sole outer inset. The heading and form cards remain full-width and aligned; other SSS report layouts are unchanged. `TECHNICAL.md` and project memory document the inherited spacing.

The authenticated browser now shows the New page at `/reports/contributions/all?provider=sss&employerId=2`. At a 1289px viewport, the AppShell card begins at x=81 and both inner cards begin at x=106, with the route main padding measured at 24px—the expected single inset. The screenshot confirms the two cards, breadcrumb, selected employer, and form; no report was submitted. `npx next build` succeeded with six pre-existing generated-Prisma filesystem tracing warnings.

### user

Make the outer-to-inner page-card spacing a global page setting, excluding breadcrumbs.

### agent

Confirmed scope: use one shared responsive page-content inset across authenticated pages, keeping breadcrumb navigation outside that added spacing. Preserve existing card-internal padding, responsive grids, and bounded dialogs. The current desktop reference inset is 24px; audit existing per-page padding before applying the shared rule to prevent compounded spacing. Expected implementation scope is the AppShell/global page styling plus directly related documentation and task records; no report-specific behavior changes are intended.

Waiting for the explicit `implement` command before changing application code.

### user

Implement this style in Purchasing pages: refine the cards, include breadcrumbs, and remove the circular buttons.

### agent

Added a shared `PurchasingPageHeader` that styles the page title/subtitle in a full-width white bordered card matching Contribution / SSS. The Purchasing landing page uses this card; Categories, Stockroom, Commissary, and Delivery also show a `Purchasing / <page>` breadcrumb before it. Removed the circular BackButton from all four subpages, replacing its navigation affordance with the breadcrumb link. Existing workspace cards, responsive layouts, and AppShell inset remain unchanged. Updated `TECHNICAL.md` and project memory.

Validation passed: focused ESLint, `npx tsc --noEmit`, all 217 tests, and `npx next build` (with six existing generated-Prisma filesystem tracing warnings). Browser verification confirmed the Categories page card/breadcrumb visually and verified the breadcrumb, heading, and absence of a Back button on Stockroom, Commissary, and Delivery.

### user

“Product updated.” should auto-close after three seconds; make the behavior global for pop-up notices.

### agent

Confirmed scope: apply one shared three-second timeout to success and informational notices across the app, including inline success banners and toast-style notices. Keep errors and modal confirmation dialogs unchanged. Incoming chat notifications retain their existing eight-second duration; loan toasts already use three seconds and will share the common timeout.

### user
Implement the confirmed global notice timeout.

### agent

Added a shared `AUTO_DISMISS_NOTICE_MS` duration of three seconds and a reusable `useAutoDismissNotice` hook. Applied it to success and informational notices on Purchasing, Contacts, Admin, system configuration, employee-profile saves, and SSS/Pag-IBIG/PhilHealth reports. Loan toasts now use the same timer; Admin page-access success is shown as a success notice instead of an error-styled message. Errors and modal confirmation dialogs retain their existing behavior, and incoming chat toasts remain at eight seconds.

Added focused timer tests for the three-second deadline and cancellation. Focused ESLint, TypeScript, all 219 tests, and `npx next build` passed. ESLint reported existing `<img>` and unused-variable warnings; the build reported six existing generated-Prisma filesystem tracing warnings.

### user

Plan: adjust the Stockroom and Commissary summary cards so three cards fit across a square screen; the card values are small.

### agent

Plan scope: update only the three summary cards (`Total Products`, `Categories / Sub-categories`, and `Stock Alerts`) in the shared `PurchasingWorkspace`, used by both Stockroom and Commissary. Keep them hidden below the existing `sm` breakpoint, retain two columns between `sm` and the selected three-column breakpoint, and leave the inventory/table layouts unchanged. The current three-column breakpoint is `xl` (1280px); moving it to `lg` (1024px) would also display all three on the current 1267px browser viewport and a 1024px square screen. Implementation would update the component and its directly related documentation/task record only.

Please confirm whether three columns should begin at `lg` (1024px) or `md` (768px).

### user
Use `lg` (1024px).

### agent

Plan confirmed: change the shared Stockroom/Commissary summary-card grid from `xl:grid-cols-3` to `lg:grid-cols-3`. Keep the cards hidden below `sm`, retain two columns between `sm` and `lg`, and leave card styling, metrics, and inventory/workspace grids unchanged. The change is limited to `components/purchasing/PurchasingWorkspace.tsx` plus the relevant technical documentation and task records. No code or TODO changes were made during planning.

Waiting for the `todo` and `implement` commands.

### user
Implement the confirmed `lg` (1024px) Stockroom/Commissary summary-card plan.

### agent

Changed the shared Stockroom/Commissary summary grid to use three columns at `lg` (1024px), preserving two columns from `sm` and hiding the cards below `sm`. Documented the responsive behavior in `TECHNICAL.md` and project memory. Visual verification on the authenticated Stockroom page confirmed three cards in one row at 1024×1024, two columns at 768px, and hidden cards at 390px. Focused ESLint and TypeScript checks passed. No full build or test suite was run for this responsive-class-only change.

### user
Implement the confirmed Stockroom/Commissary responsive table and mobile filter plan.

### agent

Implemented the Stockroom/Commissary refinement in `PurchasingWorkspace`: the Categories metric now shows only the category count; the Category column appears at `xl` and wider; mobile shows only Product and Status, hides stock plus and Edit/Delete actions, and lets eligible product names open Update Stock. Mobile filters start collapsed behind a magnifying-glass toggle beside a full-width Add Product button; desktop filters remain visible. Updated `TECHNICAL.md` and project memory.

Verified Stockroom at mobile, square, and desktop sizes: mobile controls align on one row, filters toggle open, product-name stock update opens without saving, status labels remain on one line, Category hides at 1024px and appears at 1280px, and the Categories metric shows `6`. Commissary mobile filters and location selector also toggle correctly; its currently empty inventory showed the expected mobile table structure. Focused ESLint, TypeScript, and scoped documentation whitespace checks passed. No full build or test suite was run.

### user
Implement the confirmed movable-chat-launcher plan.

### agent

Made the chat launcher draggable with pointer events for mouse/touch, clamped to 16px viewport margins, and kept click-to-open behavior while suppressing the click generated by a drag. Position is in component state only and resets on reload; the chat panel and incoming toast remain anchored. Updated `TECHNICAL.md` and project memory.

Added focused component tests for ordinary click, drag clamping at both viewport edges, click suppression after dragging, and reset on remount. The focused Vitest suite (3 tests), ESLint, TypeScript, and scoped documentation whitespace checks passed. Interactive browser verification was unavailable because the shared page redirected to `/login`; panel placement was left unchanged.

### user
Plan refinement on the Generate Contribution Report page:

- Default Applicable Month to one calendar month before the current month; adjust Applicable Year when crossing January.
- Automatically log out after five minutes of inactivity.

### agent

Proposed plan: apply the previous-month default to new SSS Contribution reports only, preserving edited reports, resumed drafts, and Loan reports. Use the existing authenticated AppShell/Sidebar logout flow for a 5-minute inactivity timeout, reset by keyboard, pointer, touch, or scroll activity. This would apply across authenticated pages, not only while the report form is open.

Before finalizing, please confirm whether the month default is only for the direct “Generate Contribution Report” page or all new SSS Contribution reports; whether the inactivity timeout is app-wide or only on that page; and whether to show a one-minute warning with a “Stay signed in” action. The existing SSS form autosaves only after a PRN is entered, so a warning could help avoid losing incomplete work.

### user
Use the previous-month default only on the direct Generate Contribution Report page. Make the 5-minute inactivity logout app-wide, and show the one-minute warning with a Stay signed in action.

### agent

Plan confirmed:

- In the direct SSS `Generate Contribution Report` New flow only, default Applicable Month to the previous calendar month and Applicable Year accordingly across January. Preserve manually selected values, edit/resumed drafts, SSS Loan reports, and other contribution-report entry points.
- On all authenticated pages, reset a 5-minute inactivity timer on keyboard, pointer, touch, or scroll activity and log out through the existing AppShell/Sidebar logout flow.
- At four minutes idle, show a one-minute warning with a `Stay signed in` action; continued idleness logs out at five minutes. Activity or the action resets the timer.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

### user
Great, then implement it.

### agent

Implemented Iteration 16:

- Fresh direct SSS Contribution New reports now default Applicable Month and Year to the previous calendar period, including January rollover. Other entry points, edited reports, and resumed drafts preserve their existing values.
- Replaced the fixed one-hour JWT lifetime with a five-minute JWT and HttpOnly cookie renewed through `/api/session/refresh` after keyboard, pointer, touch, wheel, or scroll activity. Activity timestamps synchronize across authenticated tabs; background polling does not renew the session. Refresh rechecks that the account is verified and reloads current role/access claims.
- Added the four-minute warning with `Stay signed in`; activity or the button resets the countdown. At five minutes, the existing logout cleanup runs and redirects to sign-in.
- Updated `TECHNICAL.md`, project memory, and the Iteration 16 checklist.

Validation passed: all 226 Node tests; 8 focused Vitest component/hook tests; focused ESLint; `npx tsc --noEmit`; and `npx next build`. The production build reported six existing Prisma/Turbopack dynamic-filesystem tracing warnings. In the authenticated browser, simulating four idle minutes displayed the warning; selecting `Stay signed in` dismissed it without a renewal error.

### user
Plan: units — pieces vs. cases; one case contains 24 pieces.

### agent

Current Purchasing products have one selected unit (`pcs`, `boxes`, `kg`, `liters`, `reams`, or `pack`). On-hand/reserved stock, reorder levels, and delivery-item quantities are whole numbers interpreted in that selected unit. Adding cases as a second way to enter piece-based quantities therefore needs a clear conversion policy so stock reservations and transfers remain consistent.

Proposed plan: keep `pcs` as the inventory base unit for case-enabled products, convert case quantities to pieces at the API boundary, and keep stock, reorder thresholds, availability, reservations, and saved delivery quantities in pieces. Preserve existing behavior for non-piece units. Before finalizing, clarify whether the 24-piece case size is fixed for all products or configurable per product, and which quantity-entry flows should accept cases.

### user
Case-unit decisions: use a fixed 24 pcs per case for all applicable products; accept case quantities for initial stock, stock add/set updates, and delivery quantities; show on-hand inventory in both pieces and its case equivalent.

### agent

Plan confirmed:

- Apply case conversion to products whose inventory unit is `pcs`; preserve existing behavior for other units.
- Use a fixed 24-piece case size. Cases are an alternate entry/display unit, not a separately stored inventory unit.
- Accept whole-number case quantities when adding a product's initial stock, adding or setting stock, and entering delivery quantities. Convert them to pieces before persistence and before reservation, availability, and transfer calculations.
- Keep stored stock, reservations, reorder levels, and delivery quantities in pieces. Display on-hand stock as pieces plus the case equivalent (for example, `48 pcs / 2 cases`); keep reorder levels in pieces.
- Keep unit cost expressed per piece for products using `pcs`; no case-priced cost entry was requested.
- Implement the fixed conversion as a shared rule; no per-product case-size configuration is needed.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

### user
implement

### agent

Implemented Purchasing case conversion:

- Added the shared 24-pieces-per-case rule and validated conversion for `pcs` products only. Initial stock, stock add/set, and delivery APIs convert to pieces before persistence, availability checks, reservation deltas, and transfers. Existing requests without an entry-unit field and other product units retain their existing behavior.
- Added piece/case selectors to initial stock, stock updates, and New/Edit Delivery. On-hand and delivery-available quantities show pieces with a precise cases-plus-remainder breakdown. Unit cost is labeled per piece for `pcs` products; reorder levels remain in pieces.
- Added focused conversion, entry validation, delivery normalization, and mixed-unit total tests. Updated `TECHNICAL.md` and project memory. No schema migration was needed.

Validation: 34 focused tests passed; focused ESLint, `npx tsc --noEmit`, and Problems checks passed. Browser verification was attempted, but the shared authenticated session expired and redirected before the form could be inspected. No live inventory or delivery data was submitted.

### user
Can you identify the project's programming language, framework, database, APIs, and tools? PostgreSQL is intended to run offline; the editor is Visual Studio Code.

### agent

- **Language:** TypeScript for the application; JavaScript is also used in some scripts/configuration.
- **Framework:** Next.js (App Router) with React.
- **Database:** PostgreSQL, accessed through Prisma. It can run locally without a cloud database or internet connection, provided the local PostgreSQL server is running and configured.
- **APIs:** Next.js Route Handlers providing authenticated JSON/HTTP endpoints; Prisma is used for database access.
- **Tools:** Visual Studio Code, Node.js/npm, and Prisma.

### user
Add this project-stack information to `.clinerules` so agents can understand the project when they read it.

### agent

Updated `.clinerules` with the project's TypeScript, Next.js/React/Tailwind, PostgreSQL/Prisma, API, and local-database context, plus the VS Code/Node.js/npm tools. Clarified that the app has no separate Python service, documented the actual root-level directory layout, and scoped the Python guidance as optional for any future explicitly requested service.

### user
Additional plan refinement: In the SSS View page's Actions column, replace the Add Payment icon because it currently matches the Edit icon.

### agent

The Admin Actions menu currently uses `PencilSquareIcon` for both Add/Edit Payment and Edit Report. Proposed refinement: use the existing `BanknotesIcon` for the Add/Edit Payment action so payment is visually distinct from Edit Report and consistent with the non-admin Add Payment button. Keep the action label, permissions, layout, and behavior unchanged. Include this with the SSS breadcrumb/refresh plan and add focused verification for the action icons.

No code or TODO changes made during planning. Waiting for `todo` and `implement`.

### user
Implement the SSS breadcrumb/refresh and Add Payment icon refinement.

### agent

Implemented the SSS New intent persistence across refresh, with cleanup on save, cancel, and navigation away. The direct create page uses `Contribution / SSS / New`; the saved-report dialog shows `Contribution / SSS / View`. Admin Add/Edit Payment now uses the banknotes icon, distinct from Edit Report's pencil. Updated `TECHNICAL.md` and `.agentkanban/memory.md`.

Validation passed: the intent lifecycle test, focused action-icon/View-breadcrumb tests, ESLint, TypeScript, and scoped `git diff --check`. Browser verification was attempted at the SSS contribution route, but the app remained at `LOADING PROFILE...` and report API requests were aborted, so authenticated route transitions could not be confirmed. No live reports were submitted.

### user
Plan refinement: In the Generate Contribution Report flow, dynamically omit months that already have a contribution report from the Applicable Month options.

### agent

Plan refinement scoped to new SSS Contribution reports: derive the available month options from saved reports for the selected employer and currently selected year. A month already used by any saved report (Pending, Partial, or Paid) is not selectable for another report for that same employer/year. Recompute the options when the year or report data changes. Keep the existing behavior for Loans and for editing an existing report, including its current period. Retain a final duplicate-period check so stale options cannot permit a duplicate if report data changes before save. If all twelve months are used, creation should be blocked with a clear no-months-available message.

The existing SSS report form already has a loan-only month exclusion mechanism, so implementation can extend the shared month-field logic without changing unrelated provider pages. Add focused tests for status-independent exclusions, employer/year scoping, year changes, and preserving edit behavior. No code has been changed in this planning phase.

One behavior needs your preference: if the previous-month default is already occupied, should the form require an explicit choice from the remaining months, or automatically choose an available month?

### user
Gray out months that already have a record (paid or report generated).

### agent

Plan refined per your preference: keep all twelve month options visible, but disable/gray out any month that already has a contribution report for the selected employer and year. Treat every saved report as occupied regardless of payment status. Recalculate when the applicable year or report data changes. Preserve existing Loan and edit-report behavior, and guard against duplicates at save time. If all months are occupied, show a clear no-months-available message and prevent creation.

The previous-month default may itself be disabled. Proposed safe behavior is to clear that selection and require an explicit choice from the remaining enabled months rather than silently assigning a different reporting period. Please confirm this fallback before implementation. No code has been changed.

### user
Require-selection.

### agent

Confirmed: when the previous-month default is already occupied, clear the month selection and require the user to choose an enabled month. Do not silently select another period. The plan is ready for implementation; no application code has been changed.

### user
Implement the approved Applicable Month availability refinement.

### agent

Implemented SSS Contribution month availability for new reports. Existing contribution periods are disabled and labeled `Report exists` for the selected employer/year regardless of payment status. An occupied previous-month default appears unselected and requires an explicit choice; all-twelve-occupied years block report generation with guidance. The create API also checks the employer/year/month inside an advisory-locked transaction to prevent duplicate concurrent saves. Saved-report editing and Loan month behavior remain unchanged.

Added focused coverage for status-independent occupancy, employer/year scoping, previous-month fallback, year changes, editing, disabled choices, and Loan behavior. Updated `TECHNICAL.md` and project memory. Focused Vitest tests (10 passed), ESLint, and `npx tsc --noEmit` passed. No live report was created.

### user

Plan refinement for the Contribution Page:

- Add a Status column to the SSS Payments card and show only fully paid reports. Determine paid status from `amountPaid >= amountDue`; exclude Partial and Pending reports.
- When the responsive layout stacks the employer/provider controls above the payments card, show SSS, PagIBIG, and PhilHealth as three equal-width square provider buttons in one row. Preserve the current desktop sidebar layout.
- Keep each provider's New/View actions contained within its button card so the expanded controls do not overflow beyond the box.
- The mobile instruction, “returns the button on default view,” is ambiguous. Clarify whether narrow phones should use the existing full-width stacked buttons or retain the three-square row; keep menus collapsed by default.

No application code has been changed. Implementation is pending the mobile-layout clarification.

### agent

Plan for the Contribution Page UI refinement:

- **Payment summary:** add a Status column to SSS Payments and limit displayed rows to fully Paid reports (`amountPaid >= amountDue`). Partial and Pending reports are excluded; displayed rows show a Paid badge.
- **Responsive provider controls:** preserve the vertical sidebar on desktop. When the layout stacks above the payments card, place the three provider controls in equal square columns, with the employer selector above them.
- **Action menu containment:** render New/View within the matching provider card's bounds, without overflowing outside the card.
- **Mobile behavior:** “returns the button on default view” needs clarification before deciding whether phone-width layouts revert to the existing full-width stacked buttons or retain the horizontal square row. Keep menus collapsed by default.
- **Scope:** Contribution Page launcher and SSS payment summary only; no unrelated provider-report flows. Add focused tests and update directly related documentation during implementation.

No application code has been changed; awaiting the mobile-layout choice.

### user
On mobile, use the existing full-width stacked buttons.

### agent

Confirmed: at narrow phone widths, use the existing full-width stacked provider buttons with New/View menus collapsed until a provider is opened. At the stacked tablet/small-desktop layout, use three equal square buttons in one row; retain the vertical provider sidebar on desktop. Add the SSS Payments Status column and exclude Partial/Pending reports, showing fully Paid reports only. Keep New/View within each provider card. No application code has been changed; the plan is ready for implementation.

### user
implement

### agent

Implemented the Contribution Page UI refinement. The SSS Payments summary now filters out reports unless `amountPaid >= amountDue` and displays a Paid Status column; PagIBIG and PhilHealth summaries remain unchanged. The provider launcher keeps its vertical desktop layout, switches to three equal square SSS/PagIBIG/PhilHealth action tiles at `sm` through below `lg`, and uses the existing full-width stacked buttons below `sm`. At the square-tile breakpoint, New/View controls remain inside the provider tile. Preserved the existing SSS New/View navigation changes in `EmployerProviderLauncher.tsx`.

Added focused tests for paid-only SSS rows and action-menu containment. Updated `TECHNICAL.md`, project memory, and Iteration 20. Validation passed: all 33 component tests, all 230 library tests, TypeScript, ESLint, and scoped `git diff --check`.

Browser verification on the shared authenticated Contribution Page confirmed: tablet tiles are 104×104 and aligned in one row; the expanded menu fits inside its 122×122 provider card; phone-width buttons remain full-width and stacked; desktop buttons remain in the vertical sidebar. The live SSS card shows the Status column and paid rows. No report was created or changed.

### user
Plan refinement for the three Contribution Page provider buttons:

- Replace the square provider tiles with regular rectangular buttons. Keep the three buttons side by side at the stacked tablet/small-desktop layout, the existing full-width vertical stack on phones, and the vertical sidebar on desktop.
- Place each provider label on the left and the disclosure arrow at the right edge.
- Clicking a provider should reveal its New/View menu below the button in normal flow, expanding downward and pushing following content down. Keep the menu within that provider's column; do not overlay or clip it.
- Preserve the employer selector, provider selection state, SSS New/View navigation, paid-status summary, and shared Loans launcher behavior.

No application code has changed. I interpret “label on the top left” as left-aligned text with the arrow on the right, vertically centered in a regular button; please confirm if the label should instead be literally anchored at the top-left.

### agent

Plan refinement: remove the square aspect ratio and surrounding tile frame at the stacked tablet/small-desktop breakpoint. Use regular minimum-height buttons in the existing three-column row, with the label left-aligned and disclosure chevron at the far right. Keep phone-width buttons full-width and stacked, and preserve the desktop vertical sidebar. Expanded New/View controls should appear below their trigger in normal document flow, contained within that provider's column and expanding the layout downward. Preserve all navigation, employer selection, payment-summary behavior, and the shared Loans launcher. No application code has been changed.

One detail to confirm: should “top left” mean ordinary left-aligned button text (vertically centered), or should the label be pinned to the button's top-left corner?

### user
Left-aligned and vertically centered.

### agent

Confirmed: use left-aligned provider labels vertically centered in regular rectangular buttons, with the chevron at the far right. Keep the three-button row from `sm` to below `lg`, the existing full-width stack below `sm`, and the vertical sidebar at `lg` and above. Remove the square aspect ratio/tile frame. Opening a provider reveals New/View below the button in normal flow, within its provider column and expanding the layout downward. Preserve all prior navigation and payment-summary behavior. No code has changed; the plan is ready for implementation.

### user
Also adjust the Employer dropdown; it extends outside the box when opening (see image).

### agent

The image shows the native Employer `<select>` options popup. Its opening menu is controlled by the browser and cannot be constrained by the rounded launcher card with CSS. Plan to replace it with an accessible custom combobox/listbox that opens in normal flow within the card, has a bounded scrollable options area, and expands the card downward so the provider buttons and payment card are pushed down. Preserve employer selection and change callbacks, and support keyboard navigation, selection, Escape, and outside-click dismissal. Reuse the existing contribution employer-picker accessibility pattern, but not its absolute-positioned overlay.

One behavior needs confirmation: should opening the Employer options expand the launcher card downward to contain the list, or should the list remain an overlay that covers following content while staying within the viewport?

### user
Other.

### agent

Please describe the Employer dropdown behavior you prefer beyond those two options. The screenshot shows the native Employer selector menu; it cannot be contained with CSS alone, so the implementation will need a custom picker if it must remain within the launcher card.

### user
I misclicked; choose option 1.

### agent

Confirmed: the Employer picker should expand the launcher card downward. Replace the browser-native `<select>` popup with a custom accessible combobox/listbox in normal flow; bound the options area's height and scroll within it. Opening it pushes the provider buttons and payment card down rather than overlaying or extending past the card. Preserve employer selection and callbacks, loading/error/empty states, and keyboard/outside-click behavior.

The combined plan is now ready: regular rectangular provider buttons with left-aligned, vertically centered labels and right-side chevrons; New/View expands downward within each provider column; the Employer options list expands inside the launcher card; preserve the tablet row, mobile stack, desktop sidebar, SSS navigation, and payment summary. No application code has changed.

### user
implement

### user
On mobile view, remove or hide the Status column and show the status under the Period Date.

### agent
Updated the SSS Payments card for mobile: it now has no separate Status column, and each Paid badge appears beneath the applicable period. From `sm` upward, the Payment Date and separate Status columns remain. PagIBIG and PhilHealth layouts are unchanged.

Verified with 37 component tests, TypeScript, ESLint, scoped whitespace checks, and the shared browser. At 390px, the SSS grid has two columns, the Status header/cell are hidden, and the Paid badge is visible under the period; at 1280px, the separate Status column is visible and the mobile badge is hidden.

### user
Remove the background color for the status, just color the font.

### agent
Plan refinement for Contribution / SSS filters:

- **Component scope:** `components/contribution-provider/ContributionProviderPanel.tsx`, limited to `allReportsMode` for SSS so PagIBIG and PhilHealth keep their current wording and sizing.
- **Mobile fit:** At 390px the current 144px minimum-width filters wrap into a vertical stack. Give the SSS Status and Year controls equal fluid widths below `sm` so they fit side by side within the filter card without horizontal overflow; preserve the current widths and layout from `sm` upward.
- Rename the visible labels `Payment status` → `Status` and `Applicable year` → `Year`; change the default options `All statuses` and `All years` to `All`. Keep Paid/Pending options and filter values unchanged.
- Add focused coverage for the SSS labels, default options, and compact mobile controls; update `TECHNICAL.md` and `.agentkanban/memory.md`.

No application code has changed. Waiting for the explicit `implement` command.

### user
implement

### agent
Implemented the SSS all-reports filter refinement in `components/contribution-provider/ContributionProviderPanel.tsx`: mobile Status and Year controls now share one equal-width row; labels are shortened to Status and Year, and both default options read All. Existing values and Paid/Pending choices remain unchanged, and PagIBIG/PhilHealth labels and sizing are preserved. Updated `TECHNICAL.md` and project memory.

Added focused coverage in `ContributionProviderPanel.test.tsx`. Validation passed: the related contribution tests, TypeScript, ESLint, and scoped diff checks. Browser checks at 320px and 390px confirmed side-by-side controls with no horizontal overflow; at 1280px the prior 144px control widths remain.

### user
git it

### agent

Scope confirmed: commit all current modified, deleted, and untracked worktree files. Exclude only the stale Prisma-generated `query_engine-windows.dll.node.tmp*` files; these are transient engine copies, not project changes.

### user
