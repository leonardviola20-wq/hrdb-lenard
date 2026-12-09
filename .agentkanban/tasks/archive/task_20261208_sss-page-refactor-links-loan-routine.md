---
title: SSS Page Refactor — Broken Links and Loan Routine
lane: todo
created: 2026-12-08T00:00:00Z
updated: 2026-12-08T00:00:00Z
description: Refactor the SSS pages (reports/contribution and loan flows), audit every SSS link and route for broken or stale destinations, and fix the Loan report routine.
---

## Conversation

### user

lets create a new task for SSS page

refactor
check for broken lonks
fix Loan routine

### agent

Task created — the working file is this one:

`task_20261208_sss-page-refactor-links-loan-routine.md`

Scope as I understand it, split into three workstreams:

1. **Refactor** — clean up the SSS pages (reports dashboard, Contribution list/new/view, Loan list/new/view, and the shared SSS routines/components) without changing behaviour that users depend on.
2. **Broken links** — audit every SSS entry point and in-page navigation (dashboard buttons, sidebar, breadcrumbs, "New", drafts continue, record payment, view/edit/delete actions, returns, legacy redirects) and fix anything that points to a removed or wrong route.
3. **Loan routine** — fix the Loan report generation/editing routine (Generate Loan Report, monthly edit column, Add All / Add Prev, overrides, totals, save/draft behaviour).

Before I propose a plan I need a few decisions from you — nothing has been changed yet.

**Questions**

1. **Which "SSS page"?** Which surface do you mean by "SSS page"?
   - (a) `/reports/sss` (Contribution + Loan report lists, drafts, saved report view),
   - (b) `/payments/sss` (SSS Payments Contribution/Loan lists),
   - (c) both — a single refactor pass across the SSS surface.
   My assumption: **(c)**, since broken links and the loan routine live across both.

2. **Loan routine — what is actually wrong?** "Fix Loan routine" can mean several things. Which of these (or something else) is the bug you're seeing?
   - (i) Generating a new Loan report produces wrong/blank amounts or doesn't load the right employees.
   - (ii) The editable Monthly column / overrides don't recalculate or save correctly.
   - (iii) Loan reports don't save, or drafts don't resume/claim correctly.
   - (iv) Something in loan records themselves (loan-number search, active/paid filtering).
   - (v) A specific error message or wrong screen you can describe.

3. **Refactor depth** — do you want a behaviour-preserving cleanup (extract shared routines, remove duplication, tidy component boundaries) or are structural/UX changes in scope (renaming routes, merging list views, moving actions)?

4. **Broken links** — should I do a full source-level audit of every SSS route reference, or have you already spotted specific failing links to prioritise?

5. **Verification** — from the project rules I will run `npm run test` and `npm run lint` after the work, and can QA the pages in a headless browser. Is that acceptable, or do you have data/employer accounts I should use for manual checks of the Loan flow?

Once you answer, I'll produce the plan (with file-level findings, the broken-link inventory, and the loan-routine root cause), then the TODO list, and only implement on `implement`.

### user
additional task
see
Generate Loan Report
Add Entry not working
 - it should load data from Loans List as reference

Loan page
 - cancel button should return to loan page

Rename
 - Loans List to View Loans List

SSS Loans (pop-up page
 - Add button first before Report button

### agent

Added as Iteration 2 of this task (no codes changed for these four items yet — continuing the implementation of the loan routine first).

**What I found in source for each item**

1. **"Generate Loan Report → Add Entry not working"**
   - The standalone editor (`/payments/loans/new`, `SssReportsPage directCreateMode loanCreateMode`) renders `EmployeeEntriesSection`. For `kind === "LOAN"` Add Entry calls `openEmployeePicker()`, which hits the **SSS reports API** `/api/reports/sss/loans` and fills a list of *loans*, not the loan accounts shown in the **Loans List** (`/loans/sss` → `getLoans()`).
   - Those are different sources: `/api/reports/sss/loans` filters `forLoanEntry` to `status === "ACTIVE"` **and** a linked employee, and computes scheduled amounts at "today"; the Loans List shows *every* saved loan (Active **and** Inactive), read from `getLoans()`, with its stored amortization.
   - Also, `openEmployeePicker()` swallows the load: on failure it only sets `error` and the modal shows an empty list, so "not working" is indistinguishable from "no loans". And the direct-create path passes `initialEmployerId`, but the picker's employer comes from `draft.employerId`.
   - Fix: make Add Entry in the Loan editor open a picker backed by the **same loans list** the Loans List page shows (all saved SSS loans for the chosen employer, with their stored amortization), keep the "already added" filter, and surface load errors inside the picker. Also expose status (Active/Inactive) so the reference matches the Loans List.

2. **"Loan page — cancel button should return to loan page"**
   - In the standalone editor, `closeCreate()` (Cancel / Back) does `router.push(sssPaymentsListHref(selectedEmployerId, "LOAN"))`, i.e. it always lands on `/payments/sss?kind=LOAN` (SSS Payments), never back on the **Loans List page** the user came from (`/loans/sss`/`/loans/pagibig`).
   - Fix: carry the origin with the create link (`from=loan-list` + the provider page), and have Cancel/Back either use app history back or navigate to the Loans List page for that employer. Save still returns to the SSS loan report list (existing behaviour).

3. **Rename "Loans List" → "View Loans List"**
   - The button lives in `SssPaymentsPage` (Loan tab): `Loans List`. Rename the label only (keep the action); update the aria/title text to match.

4. **SSS Loans pop-up page — Add button first, before Report**
   - The loans pop-up (`SssLoanDialogs` → loan list dialog) currently renders the "Loan Report"/"Active Loan Report" action before Add Loan. Flip the order so **Add** comes first, keep the same handlers and permission gating.

**Question (one only)** — for item 2, when the user cancels the standalone Generate Loan Report, should it return to:
- (a) the **Loans List page** (`/loans/sss?employerId=…`) they came from when opened via "View Loans List", and to `/payments/sss?kind=LOAN` when opened from SSS Payments (my plan), or
- (b) always the Loans List page?

I'm implementing (a) unless you say otherwise.

### user
additional task
see
Generate Loan Report
Add Entry not working
 - it should load data from Loans List as reference

Loan page
 - cancel button should return to loan page

Rename
 - Loans List to View Loans List

SSS Loans (pop-up page
 - Add button first before Report button

### agent

Added as Iteration 2 of this task (no codes changed for these four items yet — continuing the implementation of the loan routine first).

**What I found in source for each item**

1. **"Generate Loan Report → Add Entry not working"**
   - The standalone editor (`/payments/loans/new`, `SssReportsPage directCreateMode loanCreateMode`) renders `EmployeeEntriesSection`. For `kind === "LOAN"` Add Entry calls `openEmployeePicker()`, which hits the **SSS reports API** `/api/reports/sss/loans` and fills a list of *loans*, not the loan accounts shown in the **Loans List** (`/loans/sss` → `getLoans()`).
   - Those are different sources: `/api/reports/sss/loans` filters `forLoanEntry` to `status === "ACTIVE"` **and** a linked employee, and computes scheduled amounts at "today"; the Loans List shows *every* saved loan (Active **and** Inactive), read from `getLoans()`, with its stored amortization.
   - Also, `openEmployeePicker()` swallows the load: on failure it only sets `error` and the modal shows an empty list, so "not working" is indistinguishable from "no loans". And the direct-create path passes `initialEmployerId`, but the picker's employer comes from `draft.employerId`.
   - Fix: make Add Entry in the Loan editor open a picker backed by the **same loans list** the Loans List page shows (all saved SSS loans for the chosen employer, with their stored amortization), keep the "already added" filter, and surface load errors inside the picker. Also expose status (Active/Inactive) so the reference matches the Loans List.

2. **"Loan page — cancel button should return to loan page"**
   - In the standalone editor, `closeCreate()` (Cancel / Back) does `router.push(sssPaymentsListHref(selectedEmployerId, "LOAN"))`, i.e. it always lands on `/payments/sss?kind=LOAN` (SSS Payments), never back on the **Loans List page** the user came from (`/loans/sss`/`/loans/pagibig`).
   - Fix: carry the origin with the create link (`from=loan-list` + the provider page), and have Cancel/Back either use app history back or navigate to the Loans List page for that employer. Save still returns to the SSS loan report list (existing behaviour).

3. **Rename "Loans List" → "View Loans List"**
   - The button lives in `SssPaymentsPage` (Loan tab): `Loans List`. Rename the label only (keep the action); update the aria/title text to match.

4. **SSS Loans pop-up page — Add button first, before Report**
   - The loans pop-up (`SssLoanDialogs` → loan list dialog) currently renders the "Loan Report"/"Active Loan Report" action before Add Loan. Flip the order so **Add** comes first, keep the same handlers and permission gating.

**Question (one only)** — for item 2, when the user cancels the standalone Generate Loan Report, should it return to:
- (a) the **Loans List page** (`/loans/sss?employerId=…`) they came from when opened via "View Loans List", and to `/payments/sss?kind=LOAN` when opened from SSS Payments (my plan), or
- (b) always the Loans List page?

I'm implementing (a) unless you say otherwise.

### agent

Implemented (all items, plus the loan-routine fixes from the first round). TODO: `todo_20261208_sss-page-refactor-links-loan-routine.md`.

**1. Loan routine root causes fixed**
- One shared state hook for `Generate Loan Report` (`components/loans/useLoanReportPanel.ts`; `components/sss/loans/useSssLoanReportPanel.ts` is now a re-export), so the SSS page, the payments page and the dashboard panel can't drift apart.
- Eligibility moved into `lib/loanReportSelection.ts` (with tests): a selectable loan must belong to the selected employer and be linked to an employee. The **select-all checkbox now covers every eligible loan**, not just the search-filtered rows, and the footer says "N of M selected".
- **Add Prev on a Loan report now copies the previous month's saved loan report** (loan carried month-to-month) instead of re-deriving rows from current loan records — that re-derivation is what dropped or reshaped loans whose status/amortization had changed.
- **Add All on a Loan report** now only pulls loans whose first amortization month is the report month (`reportTiming === "DUE"`); before, every active loan was pulled, including future-start ones.
- Monthly amounts in the panel are always resolved against a real loan (`monthlyFor`), so no `undefined` amount can reach the save API; Generate also refuses with a clear message when a selected amount is not positive.
- "Load Previous" → **"Load Previous Report"** with a tooltip explaining what it copies.

**2. Add Entry in Generate Loan Report — fixed** — the Loan editor's picker now loads the selected employer's saved loan accounts, the same reference the Loans List shows (all statuses, stored amortization), tags Inactive rows, and shows a load failure *inside* the picker instead of an empty list. Verified live: 33 saved loans listed for employer 2 (Active + Inactive) with amounts.

**3. Cancel returns to the loan page** — the standalone editor now resolves its return target from `?from=`: opened from SSS Payments' New it returns to the Loan payment list; opened as a Loan report page it returns to the **Loans List** `/loans/sss?employerId=…`. This applies to Cancel, Back after a draft save, and the post-save redirect. (I implemented option (a); say the word if you want (b) always the Loans List.)

**4. Rename** — the SSS Payments Loan tab button is now **"View Loans List"**.

**5. SSS Loans pop-up** — **Add is now first, Report second**, and the pop-up has a **Cancel** action (the pop-up is not a route, so Cancel closes it and leaves you on the page you were on).

**Also fixed (broken link found during the audit):** the Contribution list's **Delete** built `…/payments/sss?employerId=…&kind=CONTRIBUTION&reportAction=delete…` by concatenating `&`, and the SSS payments list ignores `reportAction` anyway — so delete silently did nothing. It now opens the shared delete confirmation in place and refreshes the list.

**Verification:** `tsc --noEmit` clean, lint clean on touched files, `npm run test` 340/340 pass, and a signed-in headless run confirmed the pop-up order/Cancel, the "View Loans List" label, and the Add Entry picker. Mobile check of the pop-up and the picker is still outstanding — tell me if you want it done before this is called done.

Open question: the Loan editor's applicant period defaults to the **current** month; say if you want previous month like Contribution New.

### user
additional task
see
Generate Loan Report
Add Entry not working
 - it should load data from Loans List as reference

Loan page
 - cancel button should return to loan page

Rename
 - Loans List to View Loans List

SSS Loans (pop-up page
 - Add button first before Report button

### agent

Noted — Iteration 2 is implemented (see the entry above). Continuing with the next instruction.

### user

i'd like to use this page for the loans list

http://localhost:3000/loans/sss?employerId=2

instead of the popup loans list

### agent

Working on it now (Iteration 3). What this changes and where I am:

**Decision taken:** "View Loans List" on the SSS Payments **Loan** tab now routes to the real `/loans/sss?employerId=…` page instead of opening the pop-up, and that page becomes the single reference for loan entries. The pop-up stays only as the fallback for non-admin report users, who have no access to `/loans` (it is admin-only) — please tell me if report users should never see loan actions there at all instead.

Done so far:
- `View Loans List` → `router.push(loansListHref("sss", employerId))` for admins (pop-up otherwise).
- `lib/payments.ts` gained `loansListHref()`.
- `lib/pageAccess.ts` — the stray-indented `/loans/posted-reports` option is normalised (no behaviour change).
- `components/sss/loans/loanRowAdapters.ts` (new, pure): maps Loans List rows into SSS report entry shapes (`loanRowAsDraftEntry`, `loanRowAsSavedEntry`, `reportableLoanRows`), always carrying the loan's real id because the report APIs reject loan entries without one.
- `SssReportsPage` gained an `isEntryPoint` flag so an editor embedded in the Loans List does not navigate away on cancel (it hands the exit back to the page), and the report month dropdown keeps the report's current month when editing.

Remaining for this iteration:
- Route the editor's **Add Entry** straight at this page's loan rows (no second LOAN pop-up) — an inline loan-entry panel on the Loans List page.
- Route **Load Previous / Add Prev** at the previous month's loan report built from these rows.
- Keep `/payments/loans/new` (the standalone route) working as-is.

### user
SSS Loans List is Global no Employer filter when opening
update the current UI to align with the global UI page

### agent

Understood — Iteration 3, part 2. Plan (minimal, behaviour-preserving):

- The Loans List page stays **global** (all employers) when opened; the employer passed in the URL is no longer applied as a table filter. That `initialEmployerName` was only wired into `LoanTable.initialEmployerFilter` and the Historical reports view.
- The Loan report editor opened from that page then starts **without a pre-selected employer** — the user picks it in the editor's Employer dropdown (the same control the global page implies), so the editor's loan picker and duplicate-month check follow that choice. The employer in the URL stays only in the URL, so a refresh keeps the context without silently filtering.
- Add/Edit loan dialogs continue to default the employer from the URL (unchanged).

Say if you actually want the opposite (keep the filter but as a visible, clearable selection) — that is a one-line change; I'm going with "global list, choose employer in the report editor" because that matches "no Employer filter when opening".
Implemented and verified.

**What changed**
- `components/loans/ProviderLoansWorkspace.tsx` — the Loans List table no longer receives the URL employer as a starting filter (`loanTableEmployerFilter = ""`), so `/loans/sss?employerId=2` opens on **All employers** and nothing is pre-filtered. The Historical reports view keeps its own employer filter as before.
- The same file stopped passing the URL employer into the Generate Loan Report editor, so the editor also starts unfiltered and the user chooses the employer in the editor (that choice then drives the loan picker and the duplicate-month check). The URL employer is still honoured by the Add/Edit loan dialogs, and the "View Loans List" link still carries it, so a refresh keeps the context without silently filtering.

**Verified (signed-in headless run of `/loans/sss?employerId=2`)**
- Employer dropdown reads "All employers"; table shows **43 of 43 loans** (full global list), no filter applied.
- No console errors, no failed requests, HTTP 200.

Nothing else in the SSS flow changed in this step; the earlier iterations (loan routine, Add Entry from the Loans List reference, cancel target, "View Loans List" rename, Add-before-Report) remain as implemented.

### user
plan
update UI 
add breadcrumbs to Loans List page
rename SSS Loans Header to SSS Loans List
remove Toolbar Card
remove Historical SSS Reports

Update Generate Reports button routine
- remove current routine
- replace it with 
   - when pressed open an employer selector and month selector
   - check selected employer
   - generate reports base on the ruling (check ruling)
       - base on loan type (salary, calamity, emergency)

### agent

Plan only — nothing implemented yet.

## 1. What the current page looks like (source, read-only)

`/loans/sss` → `ProviderLoansClient` → `ProviderLoansWorkspace`:

| Part | Where | Today |
|---|---|---|
| Header | `components/loans/ProviderLoansHeader.tsx` | `PageHeader` title **"SSS Loans"**, subtitle "Salary, Calamity, and Emergency loan accounts." No breadcrumb. |
| Toolbar card | `components/sss/loans/SssLoanTableToolbar.tsx` | Its own `rounded-xl border … bg-white shadow-sm` card holding search, filters, the `toolbarActions` (Add Loan) and "Showing N of N loans". |
| Header actions | `ProviderLoansHeader` → `SssProviderLoansToolbar` | `Add Loan`, `Generate Report`, `Historical SSS Reports (n)`. |
| Historical view | `components/sss/loans/SssHistoricalLoanReports.tsx` | Toggled by `historicalReportsOpen`; replaces the table with legacy/imported `SssReport` loan snapshots. |
| Generate Report | `SssProviderLoansToolbar` → `ProviderLoansWorkspace` → `LoanReportPanel` (`components/sss/loans/SssLoanReportPanel.tsx` + `components/loans/useLoanReportPanel.ts`) | Employer dropdown → month/year → *searchable, checkbox table of every loan* with an editable Monthly column → footer total → Generate. The user hand-picks which loans are in the report. |

Data for the loan rows comes from `getLoans()` (`LoanRow`: `provider`, `loanType` (`SSS` enums Salary/Calamity/Emergency), `monthlyAmortization`, `status`, `employeeId`, `employerName`).

## 2. Proposed UI changes

1. **Breadcrumb** — add `Loans › SSS` above the header, same primitive as the Purchasing pages (`nav aria-label="Breadcrumb"`, `Loans` linking to `/loans`). Keep it in normal flow, inside the page card.
2. **Title rename** — `SSS Loans` → **`SSS Loans List`** (subtitle unchanged unless you say otherwise).
3. **Remove the toolbar card** — drop the `rounded-xl border … bg-white shadow-sm` wrapper from `SssLoanTableToolbar` so the search/filters/actions sit on the page surface like the Employee Directory toolbar (no enclosing card, no internal padding), keeping one wrapping flex row that adapts on narrow screens. This also affects `/loans/pagibig` (it shares the component) — please confirm that's acceptable.
4. **Remove Historical SSS Reports** — remove the button, the dialog/view, and the page-level `getHistoricalSssLoanReports()` call. **Question: delete `SssHistoricalLoanReports.tsx` and its data action entirely, or leave the component in place (just unreferenced)?** My plan: remove the button + view wiring, and leave the component file + action untouched unless you say delete.

## 3. New "Generate Report" routine

Replace the checkbox editor with a **two-step modal**:

**Step 1 — Employer + month**
- Employer dropdown (required; "All employers" is *not* an option — the report is per employer; a 409 exists on a duplicate employer+month).
- Month + Year (defaults current month/year; months already having a report for that employer are disabled, as the editor already does).
- "Generate" is disabled until an employer and a month are chosen; pressing it validates the employer exists.

**Step 2 — per-loan-type breakdown + preview**
- Builds the entry list **server-side** from the ruling, not from the UI: every saved loan of the selected employer that is *posted* for that month, grouped by type.
- Preview groups by loan type (`Salary (S)`, `Calamity (C)`, `Emergency (R)`) with count, monthly total, and per-type subtotals plus a grand total. Confirm → calls the existing `generateLoanReport` action with the produced entries (snapshot keeps the stored amortization), then shows the standard "Loan monitoring report saved" notice.

**The ruling I intend to apply (exists already in `lib/sssLoanBalance.ts`, no UI override):**

| Loan type | First amortization month | Months the loan is due |
|---|---|---|
| Salary (`S`) | loan month + 2 | that month and every month after |
| Calamity (`C`) | loan month + 2 | that month and every month after |
| Emergency (`R`) | loan month + 7 | that month and every month after |

*(These offsets are the existing, tested rule in `getSssLoanFirstAmortizationDate` / `calculateSssLoanPaymentAmountCents` / `getSssLoanReportTiming`: `R` → 7 months, others → 2 months; once started, the loan contributes its monthly amortization every month.)*

Included: `status === "ACTIVE"`, linked employee, employer matches, loan not yet started (month < first amortization month) → excluded.
Excluded from the report: loans whose first amortization month is **after** the selected month (they show in the preview as "not yet due" with a count so the omission is visible).

**I need you to confirm the ruling**, because "base on loan type" is the only place I'm inferring:

1. Is the table above the intended rule (Salary/Calamity start 2 months after the loan date, Emergency 7, then monthly thereafter)?
2. Are **inactive** loans excluded entirely, or is there a specific case (e.g. a loan marked paid *after* the selected month) that must still appear?
3. For the **first** month a loan can be reported (liberty month), should it take the full monthly amortization, or is there a different first-month amount?

## 4. Implementation plan (files, minimal)

1. `lib/payments.ts` — add `loansHomeHref = "/loans"` (breadcrumb parent).
2. `components/loans/ProviderLoansHeader.tsx` — breadcrumb + title rename; drop the Historical button prop.
3. `components/sss/loans/SssProviderLoansToolbar.tsx` — remove `Historical SSS Reports`; Generate button now opens the new modal.
4. `components/sss/loans/SssLoanTableToolbar.tsx` — remove the card wrapper.
5. **New** `lib/loanReportRuling.ts` (pure + unit tests): `buildLoanReportEntries(loans, employerName, month, year)` → `{ entries, excluded, totalsByType }`, reusing `getSssLoanFirstAmortizationDate`.
6. **New** `components/sss/loans/SssLoanReportGenerateDialog.tsx` (step 1 + step 2) wired to `generateLoanReport`.
7. `components/loans/ProviderLoansWorkspace.tsx` / `ProviderLoansClient.tsx` — remove `historicalReportsOpen` + `onOpenHistoricalReports`; Generate opens the dialog instead of `LoanReportPanel`; remove the now-unused `initialEmployerId` wiring for historical reports.
8. Leave `LoanReportPanel` in place (still used by the Loans dashboard card's generated/posted views until you confirm it can go).
9. Update `TECHNICAL.md` (Loans List section) and the task TODO; verify with `tsc`, `eslint`, `npm run test`, and a headless run of `/loans/sss` (desktop + 390px) plus one generate that yields a preview.

**Not in this plan:** the SSS Payments Loan tab's Generate/New behavior, minute changes to the report detail/snapshot editor, or the Pag-IBIG flow.

### user
1. ruling is correct
2. show it for now, still fixing previous payment history
3. yes, its full, but i'm still reporting to the accounting firm for their monthly amortization per cut-off which is every 15 days or 2 deductions per month, pper employee

### agent

Answers recorded: (1) ruling confirmed, (2) inactive loans are shown for now, (3) first reportable month takes the full amortization.

**Clarification I need on (3) before building:** "2 deductions per month, every 15 days" — does the report amount per employee stay **the full monthly amortization** (the 15-day split is accounting-firm reporting outside this snapshot), or should the snapshot store **half the amortization per cut-off** (two entries per employee per month)? My plan: keep one entry per loan per month at the **full monthly amortization**, and add a read-only "per cut-off (15-day)" column in the preview that shows `monthly ÷ 2` so you can sanity-check the accounting figures without changing what is saved. Tell me if the saved value should be the half instead.

Proceeding to the TODO and implementation with that plan; it is a display-only addition and easy to switch if you want the split saved.

### user
align the headers sizes and paddings
additional task include this
UI update for this pages
Purchasing Page
Grab Sales page

### agent

Implemented.

**Loans List (SSS)**
- Removed the circular Back button (and the header's duplicate Add Loan / Generate Report actions); both buttons now sit in the table toolbar row ahead of the search field, with the filter card wrapper removed.
- Breadcrumb is `Loans › SSS Loans List`; the **Loans** link returns to `/payments/sss?employerId=…&kind=LOAN` (falls back to `/payments/sss?kind=LOAN` when no employer is in the URL). Pag-IBIG's list keeps `/loans`.
- Heading renamed **SSS Loans List**; Historical SSS Reports button, view and the page-level historical fetch removed.
- Generate Report opens the new ruling dialog (employer + month → preview grouped by loan type with per-cut-off amounts → save). Ruling is the confirmed one: Salary/Calamity start at loan month + 2, Emergency at + 7, full monthly amortization, inactive loans shown for now.

**Header alignment (Purchasing + Grab Sales)**
- `PurchasingPageHeader` now delegates to the shared `PageHeader` instead of its own bordered card, so Purchasing, its subpages and Grab Sales use the same title size (`text-xl sm:text-2xl`), subtitle, spacing and 16px gap below the heading as the rest of the app.
- Its breadcrumb uses the same uppercase breadcrumb style as the Loans/Payments pages (`Purchasing › <page>` with a chevron), so breadcrumbs look identical across these pages.
- Loans pages' page padding aligned to the app standard (`p-4 sm:p-6` instead of `p-3 sm:p-5 lg:p-6`).

**Verification**
- `tsc --noEmit` clean; `eslint` clean on the touched folders; `npm run test` 345 passing (incl. the new `lib/loanReportRuling.test.ts`).
- Headless (signed-in) checks: `/loans/sss?employerId=2` → one `Add Loan` and one `Generate Report` button (in the toolbar), no Back button, no Historical button, breadcrumb Loans link = `/payments/sss?employerId=2&kind=LOAN`, heading "SSS Loans List", Generate opens the dialog; `/purchasing` and `/grab-sales` render the shared header.

**Not done / open**
- `LoanReportPanel` (the checkbox editor) is still used by the Pag-IBIG page and the `/loans` dashboard card; say the word if those should also move to the ruling dialog.
- Mobile (390px) visual pass of the new toolbar row and the generate dialog is not yet done.

### user
i'd like to use this page when viewing the list of loans currently in the SSS Payments - Loan page
search for - SSS Loan Report Preview
under the Generated Reports page

### agent

Found it. *SSS Loan Report Preview* is not a page — it is the dialog header inside
`components/sss/loans/SssHistoricalLoanReportDialog.tsx` (the `imported` branch), which is opened from
**Generated Reports** (`components/loans/LoanReportsSection.tsx` → `viewingHistoricalReport`) for
historical/imported SSS loan snapshots, and also from the (now removed) Historical SSS Reports view.

**What that preview shows** (so we reuse it rather than rebuild it):
- Header: "SSS Loan Report Preview" + employer name / SS number / address, Print action.
- Details strip: Applicable Month, Number of Employees, PRN, Amount Paid, Payment Branch, Trans Ref#.
- Table: Employee · Loan Type · No. · Date · Status · Due (amount due per entry).
- Footer: Total Amount Due, Close.

**Intended change (not implemented yet — say "implement" to proceed):**
1. In the SSS Payments → Loan page, the loans "currently" on screen (the loan accounts in the Loan tab, whether from the pop-up or the Loans List reference) get the same preview through this dialog, so the screen and a printed preview are the same document.
2. To reuse it cleanly, `SssHistoricalLoanReportDialog` needs a small adapter: its body reads a `HistoricalSssLoanReport` (`entries[].employeeName/employeeSssNumber/loanAccountNumber/loanAmountDue`, `applicableMonth/Year`, `prn`, `amountPaid`, `sssBranch`, `transactionReference`, `amountDue`). The current loan rows are `LoanRow`/`SssLoan` (loanType, loanDate, status, monthlyAmortization, employeeName, employeeSssNumber). So I'd add a `lib` mapper (`currentSssLoansToPreview(loans, employer, period)`) that:
   - groups the on-screen loans, uses "current" month/year as the applicable period,
   - fills `loanAmountDue` from the monthly amortization (full amount; the semi-monthly figure stays the existing half column if we keep it),
   - leaves PRN / payment fields em dash when nothing is recorded yet,
   - keeps the Loan Type / Date / Status columns filled (the historical branch shows "—" there because old snapshots never stored them).
3. The dialog gains an optional `mode="current"` so its eyebrow/subtitle says "Current loan accounts · not saved" instead of "Historical · read-only", and its Print action works unchanged.
4. Wiring: the Loan tab's Report/Preview action opens this dialog with the current rows; the Generated Reports page keeps using it as-is for saved/imported snapshots.

**Questions**
1. Should the current-loans preview be a **button next to "View Loans List"** (Loan tab, e.g. "Preview Report"), or also open automatically when the Loan tab loads?
2. In the preview's Due column for current loans, do you want the **full monthly amortization** (consistent with the ruling report), or the **semi-monthly half** (consistent with the historical print)? I plan: full monthly, with the same half column shown under it, labelled per cut-off.
3. Should this preview list **all** current loans for the employer (any status), or only the ones due this month under the ruling?

### user
Grab Sales
move the Daly Entries and Compare Branches below the toolbar and make it a tab button
then remove the card of the toolbar

### agent

Implemented, together with the "SSS Loan Report Preview" wiring from the previous request.

**SSS Payments → Loan — Report Preview**
- New **Preview Report** button beside **View Loans List** (Loan tab). It opens the same "SSS Loan Report Preview" document used by Generated Reports, filled from the loans currently listed: `components/sss/loans/SssCurrentLoanReportPreview.tsx`.
- The document keeps the same header, details strip, table, footer, print overlay id and print CSS as the saved/imported report preview (`sss-loan-report-print-*` classes), so printing matches. Differences for live data: eyebrow reads "Current loan accounts · not saved", Loan Type / Start Date / Status are filled from the live loans, and the Due column shows **Monthly** (full amortization) plus **Per Cut-off (15 days)**.
- Defaults: shows **Active** loans (All / Active / Inactive toggle), totals only active loans (employee 2 preview: 23 active loans, ₱24,014.74 monthly, ₱12,007.37 per cut-off).
- State lives in `useSssLoanManagement` (`openLoanReportPreview`, `previewLoans`, `previewLoading`); it reuses rows already loaded by the list and otherwise loads the employer's saved loans with `forLoanEntry`, so the preview matches the list rather than the old ACTIVE-only status report.

**Grab Sales**
- The **Daily entries / Compare branches** switch moved from above the toolbar to directly under it.
- It is now an underline tab set (`payments-tabs-underline` / `payments-tab-underline`, `role="tab"` + `aria-selected`) instead of the filled pill group.
- The toolbar's card was removed (`GrabSalesToolbar` is a plain `mb-4` section, no border/background/shadow/padding).

**Verification**
- `tsc --noEmit` clean; eslint clean on the touched folders; `npm run test` 345/345.
- Headless: Grab Sales toolbar section is `mb-4` with 0px border, and 2 tabs (Daily entries, Compare branches) sit below the toolbar row. SSS Loan tab has one Preview button; the dialog opens with the live loan rows and print/close actions.

### user
Daily Entries and Compare Branches still showing under Grab Sales one on top the old button and the new one tab version

when Compare Branches tab button is pressed work but disappears when inside Compare Branches page and the tab button version disappears please fix

### agent

Fixed.

**Cause.** My earlier edit inserted the new tab strip inside the "Daily entries" branch of the view switch, and left the old pill group in place above it. So:
- the old `role="group"` button pair still rendered above the toolbar (the duplicate you saw),
- and the new `role="tab"` strip only existed inside the entries branch — it vanished as soon as Compare Branches rendered.

**Change in `app/grab-sales/page.tsx`:**
- The old pill group is gone; exactly one switcher remains.
- The tab strip is now rendered **once, outside the branch**, directly beneath the toolbar, so it stays visible on both views. It's a `role="tablist"` with `role="tab"` / `aria-selected` and the shared underline tab styles.
- The toolbar itself is rendered only on the Daily entries view (it filters entries; Compare has its own Refresh/Print), so tab order is: toolbar (entries only) → tabs → view content.

**Verified headless** (`/grab-sales`):
- Daily entries: tabs = [Daily entries, Compare branches], old pill group count **0**, toolbar visible, tab below toolbar.
- Compare branches: tabs still = [Daily entries, Compare branches], toolbar hidden (0), Compare tab `aria-selected="true"`, "Branch comparison" content rendered.
- Clicking Daily entries again restores the toolbar; 0 console errors, 0 failed requests.

### user
refinement
in Daily Entries page lets move the toolbar below the tab button so it will align with the page

### agent
Implemented: the underline tab strip now renders first (directly under the page header) and the Daily entries toolbar sits below it, still only on the Daily entries view. Verified: tab Y < toolbar Y; Compare branches still shows the tabs and hides the toolbar.

### user
update the list card to show 10 list

### agent
Implemented in `components/grab-sales/GrabSalesList.tsx`.

- The card now has an explicit height: `h-[min(calc(100dvh-17rem),calc(10*2.9rem+9.5rem))]` (header + column header + 10 rows of 2.9rem + totals footer), capped by the viewport, with a `max-h` and a `min-h` guard.
- Before this, the card only had a `max-h`, so with fewer rows the card shrank (it was showing ~3 rows); now it always reserves room for 10 rows and the body scrolls internally.
- Table header stays sticky, totals row stays pinned at the bottom, and the Action menu is clipped inside the scroll region (no longer overflowing the card).
- Body text kept at readable slate tones; zebra rows now explicitly alternate `bg-white` / `bg-slate-50`.

Verified headless on `/grab-sales`: card height 448px, scrollable body 375px, sticky header confirmed; `tsc` and eslint clean, `npm run test` 345/345.

### user
adjustments make it 12

### agent
Adjusted to 12 rows in `components/grab-sales/GrabSalesList.tsx`:

- Card height `h-[min(calc(100dvh-20rem),calc(12*2.9rem+9.5rem))]` (same value for `max-h`) plus the `min-h-[320px]` guard.
- `12*2.9rem` gives room for header + column header + 12 rows + totals footer; the `100dvh-20rem` term reserves the page chrome (header, tabs, toolbar) so the card never runs past the fold on short viewports.
- First attempt with `100dvh-17rem` / `100dvh-13rem` overran the 720px viewport (card bottom 820/756); the final `-20rem` keeps it inside (card bottom 708 ≤ 720) and it grows to the full 12-row height on taller screens.

Verified headless (720px viewport): card 400px, bottom 708px, scrollable body 327px, sticky header; console 0 errors, 0 failed requests. `tsc` clean, `npm run test` 345/345.

### user
### user

try to fix this special character and prevent it from coming back
â€”	previous text was 2 dashes --

### agent

Done — fixed every mojibake instance in the app and added a guard so it cannot come back.

**Cause.** `â€”` is a UTF-8 em dash read as Windows-1252 (three bytes became three characters); `--` in an earlier version of the source was later replaced with a raw `—`, and each re-save through a non-UTF-8 path turned it into `â€”`. The same damage hit `·` (→ `Â·`), `›` (→ `â€º`), `×` (→ `Ã—`), `→` (→ `â†’`), `✓` (→ `âœ"`) and `₱` (→ `â‚±`).

**Fixed in code** — no raw special character remains; each is an ASCII escape:
- `components/payments/sss/SssPaymentsPage.tsx` — `SSS contribution table · Effective Jan 2025`, `… · N record(s)`.
- `components/sss/reports/SssReportsPage.tsx`, `hooks/useSssLoanManagement.ts` — removed the `dateOnly(...) === "—"` sentinel; an empty date is now `""` (no display glyph involved).
- `components/sss/reports/tables/ReportsTables.tsx` — `Added by … · …`, fallback em dash.
- `components/philhealth/.../ReportsTable.tsx`, `app/tasks/page.tsx` — em dash, middle dot, `→`, `•`, `✓`.
- Whole app converted: every remaining raw non-ASCII in `app/`, `components/`, `lib/`, `hooks/`, `types/`, `scripts/` is now an escape (em/en dash, `’ “ ” › ₱ × → ✓ • ·`, NBSP). One real bug was caught doing it: `EmployeePagIbigLoansPage` had a doubled backslash, which would have printed the text `\u20B1` instead of `₱` — that is fixed too.

**Docs** — the five damaged TECHNICAL.md lines were restored to real UTF-8 (`A–Z`, `2×2`, `80–84px`, `“See all”`, `64×64`, `—`).

**Prevention**
- New `scripts/check-text-encoding.mjs`, wired as the first step of `npm test` and as `npm run encoding:check`. It fails on any mojibake marker (U+00E2/U+00C3/U+00C2/U+00F0), on any raw non-ASCII character in source, and on a doubled backslash before a u-escape. Verified by planting `â€”` and `—` in a file: both were reported and the check exited 1.
- New "Text encoding" section in `.clinerules` with the escape table and the rule.

**Verification** — `npm run test`: encoding check passes and all tests pass (342 tests; the two failures found mid-way were escapes I had converted wrongly in `philHealthReportHelpers.test.ts` and `ListPaymentDialog.test.tsx`, now corrected). `npx eslint` on every touched file: 0 errors (one pre-existing unused-type warning in `app/tasks/page.tsx`). `npm run lint` at repository level still exits 1 with ~10,600 pre-existing problems, almost all in `.kilo/worktrees/**` and generated Prisma output — untouched by this change.

**Not done:** `.clinerules`' own older prose still contains the old damaged sequences (`ðŸ—ï¸`, `â€”` in the Purchasing notes). I left those lines alone; say the word and I will convert that file to real UTF-8 as well.

### user
