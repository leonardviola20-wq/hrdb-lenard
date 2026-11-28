# Reports — Contribution Page
## SSS Button
- [x] Activate the SSS **New** action from the Contribution Page; it navigates to the existing SSS Contribution Reports page with the selected employer and contribution mode.
- [x] Check the existing SSS contribution data-entry flow and confirm required fields and save behavior.
- [ ] On the SSS Contributions Reports page, use the existing **Add** action to open the report form.

## Findings
- The SSS provider submenu is rendered by `components/EmployerProviderLauncher.tsx`; **New** now navigates to the existing SSS report page. **View** continues to carry `provider` and `employerId` to the all-reports route.
- The Contribution Page requires an employer selection before provider actions activate. The SSS report page is `/reports/sss`; it accepts `employerId` and defaults to `kind=CONTRIBUTION` unless `kind=LOAN` is specified.
- The existing report page has an **Add** action that opens the contribution-report creation modal. New reports default to the selected employer and current month/year.
- Required report fields: Employer, PRN (Payment Reference Number), Applicable Month, Applicable Year, and Amount Due. A report must contain at least one employee entry, and each contribution entry needs a valid compensation range (MSC).
- The form calculates the employee-entry total. **Generate Report** remains disabled until entries are configured and their total matches the positive Amount Due; the user reviews the report before **Save Report** submits it. The server validates the same core fields and total. Draft autosave/save remains part of the existing flow.

## Reuse assessment (no new data-entry code)
- The existing SSS report page already contains the contribution form, data-entry components, employee selection and MSC picker, report calculations, review/save flow, draft handling, and API integration. Reuse these rather than generating a second form or new API.
- Implemented lowest-change path: SSS **New** navigates to `/reports/sss?kind=CONTRIBUTION&employerId=<selected employer>`. The selected employer and contribution mode are preselected; the user presses the existing **Add** button to open the current form. This only wires the launcher; no SSS form code or API changes were needed.
- Immediate form opening is not part of this implementation; it would require a small route-intent handler in `components/SssReportsPage.tsx` while still reusing the existing form.
- In either option, leave SSS **View**, PagIBIG and PhilHealth actions, report APIs, authorization, and existing validation unchanged.

### Minimal implementation files (after approval to implement)
- `components/EmployerProviderLauncher.tsx` — replaced the disabled SSS **New** placeholder with a link to the existing SSS contribution page, carrying the selected `employerId` and `kind=CONTRIBUTION`; employer gating and existing **View** action are preserved.
- No form, API, schema, or new files are needed for the lowest-change option. Only add a small `components/SssReportsPage.tsx` route-intent handler if immediate form opening is explicitly required.

### Existing reusable entry points
- `components/sss-reports/page/ReportsToolbar.tsx` — existing **Add** button.
- `components/sss-reports/hooks/useSssReportForm.ts` — existing `openCreate()` resets the form with selected employer/current month and year, then opens the modal.
- `components/sss-reports/dialogs/ReportFields.tsx`, `EmployeeEntriesSection.tsx`, and `CreateReportModal.tsx` — existing form UI; no replacement is needed.
- `components/sss-reports/routines/reportCrud.ts` and `/api/reports/sss` — existing save behavior and server validation; no duplicate endpoint is needed.

### Implementation and verification
- [x] Enable SSS **New** only through the employer-gated provider menu; it navigates to `/reports/sss` with `employerId` and `kind=CONTRIBUTION`.
- [x] Keep the existing SSS **Add** form and all report APIs/validation; no data-entry code or new files were needed.
- [x] Preserve existing **View** and the disabled **New** placeholders for PagIBIG and PhilHealth.
- [x] `npm run test` — 217 passed, 0 failed.
- [x] `npx eslint components/EmployerProviderLauncher.tsx` and `npx tsc --noEmit` — passed.
- [x] `npm run lint` was attempted; repository-wide lint reports existing errors in generated and unrelated files (3,041 errors, 7,541 warnings). The changed component passes targeted ESLint.
- [ ] Verify the authenticated interaction in a browser. The browser reached the app login page successfully (HTTP 200, no console or request errors), but could not exercise the employer-gated action without a signed-in session.

### Agent update
Implemented the smallest reuse path in `components/EmployerProviderLauncher.tsx`: SSS **New** now links to the existing SSS contribution reports page with the currently selected employer and contribution kind. On that page, the existing **Add** action opens the current report form. No form, API, schema, or additional file was created. Updated `TECHNICAL.md` and this task note. Tests, type-checking, and targeted lint passed; full repository lint reports unrelated/generated issues. Browser interaction remains unverified because the available browser session reaches Login and has no signed-in session.

 


## Iteration — Contribution / SSS reports list and New action
### Requirements
- [x] In the Contribution / SSS all-reports list, add a `Trans Ref#` column populated from the saved report transaction reference.
- [x] Sort SSS contribution rows descending by applicable period (year, then month).
- [x] Render status with semantic colors: Paid green, Partial amber, Unpaid rose (derive partial from amount paid vs amount due).
- [x] Rename `View` column to `Actions`; retain the eye button and add an ellipsis action menu with icon-only Add/Edit Payment, Edit Report, and Delete Report actions, following the existing SSS report permissions and API rules.
- [x] At narrower widths, hide Trans Ref# below `xl`, then PRN Number below `md`; keep the other columns visible.
- [x] Make the Contribution Page SSS **New** action open the existing create form immediately, titled `Generate Contribution Report` with subtitle `Build the report first. Payment details are recorded after payment.`

### Findings before implementation
- The all-reports route is `app/reports/contributions/all`; SSS is rendered through `components/ContributionProviderContent.tsx`, `components/contribution-provider/ContributionProviderPanel.tsx`, and `ContributionReportsTable.tsx`.
- SSS report data already includes `transactionReference`, `amountPaid`, `amountDue`, `payDate`, and `canEditPayments`; the contribution data hook currently drops `canEditPayments`.
- The SSS-only annual reports table already has an eye icon, an ellipsis control, and callbacks for view/payment/edit/delete. Its menu labels are text, not icon-only. Existing APIs enforce Admin-only report edit/delete and permit regular authorized users to record an initial payment; only Admins may edit a recorded payment.
- The existing create modal already renders the requested `Generate Contribution Report` title and subtitle for `kind=CONTRIBUTION`. The SSS route needs a one-time create intent to open it immediately from the Contribution Page New action.
- Existing SSS payment/report dialogs, save routines, authorization, and APIs should be reused; do not duplicate those operations in the all-reports page.

### Architecture check / proposed files (no application code changed yet)
- Component scope: `ContributionReportsTable.tsx` renders the contribution report list, while an extracted SSS-only row-actions component handles accessible icon actions and delegates existing workflows.
- Custom hooks needed: No new hooks. Reuse `useContributionProviderData` and existing SSS report hooks/routines.
- New sub-components: Yes, add a focused `components/contribution-provider/SssContributionRowActions.tsx` so the table stays presentation-focused and its action state/menu behavior is isolated.
- New types/helpers: No new shared types planned; use existing `ContributionReport`, existing report data, permission flag, and SSS route/API contracts.
- Proposed file breakdown:
  - `components/contribution-provider/ContributionReportsTable.tsx` — SSS columns, sorting presentation, status badges, progressive responsive hiding, and Actions column; leave PagIBIG/PhilHealth list behavior unchanged.
  - `components/contribution-provider/SssContributionRowActions.tsx` — eye and ellipsis UI, icon-only menu items, menu dismissal/accessibility, callbacks.
  - `components/contribution-provider/useContributionProviderData.ts` — retain SSS `canEditPayments` from the existing API response.
  - `components/ContributionProviderContent.tsx` / `components/contribution-provider/ContributionProviderPanel.tsx` — pass permission and SSS action callbacks into the list, reusing existing authorized report actions rather than duplicating their mutation logic.
  - `components/EmployerProviderLauncher.tsx` — add a one-time create intent to the existing employer-scoped SSS New link.
  - `components/SssReportsPage.tsx` — consume the create intent and call the existing `openCreate()` flow; leave the existing modal title/subtitle and form code intact.
  - `TECHNICAL.md` — update the contribution list and SSS New behavior documentation.
- Verification after approval: targeted ESLint and `npx tsc --noEmit`, `npm run test`, `npm run lint` (noting prior unrelated repository lint failures), and browser QA where a signed-in session is available.

### Agent update
Implemented the SSS-only contribution list layout and the SSS New route intent using the existing form and SSS report APIs. SSS rows sort by applicable year/month descending, show Trans Ref#, status badges, and an Actions column; columns hide progressively (Trans Ref# below `xl`, PRN below `md`). The eye opens report details. Admin ellipsis actions route to the existing payment/edit/delete flows, and authorized non-admin users retain initial-payment access on unpaid rows. SSS New now opens the existing `Generate Contribution Report` modal directly. Updated `TECHNICAL.md` and `ContriPage.md`.

Verification: `npx tsc --noEmit` passed, targeted ESLint for modified UI files passed, and the test command reports 217 passing. Repository-wide `npm run lint` still reports existing generated/unrelated lint errors. Browser interaction could not be confirmed because the app requires sign-in.
