---
title: Payments page audit
lane: done
created: 2026-12-22T00:00:00.000Z
updated: 2026-12-22T00:00:00.000Z
description: Audit the Payments module — duplicate routes/components, bugs, and route map
---

## Conversation

### user

lets audit payments page
 - right now it has duplicate
 - check for bugs
 - check for routes

### agent

**Audit only (plan/analysis, no code changed).** Findings from reading `app/payments/**`, `components/payments/**`, `lib/payments.ts`, the `/api/reports/**` handlers, and the legacy `app/reports/**` / `app/loans/**` redirects.

---

## 1. Duplicates

### A. Duplicate/competing route trees

| Route | Renders | Status |
|---|---|---|
| `/payments` | `PaymentsLanding` — employer selector + analytics, or the confirmed employer profile (SSS / Pag-IBIG / PhilHealth cards) | **Canonical entry** |
| `/payments/sss?employerId=&kind=` | `SssPaymentsPage` — employer SSS Contribution / Loan list | **Canonical** |
| `/payments/pagibig?employerId=&view=payments\|members` | `PagIbigReportsPage` | **Canonical** |
| `/payments/philhealth?employerId=&view=reports\|employees` | `PhilHealthReportsPage` | **Canonical** |
| `/payments/pagibig/loans?employerId=` | `PagIbigLoansPage` — **no link in the app points here**; `PagIbigLoansPage` is only referenced by its own `BackButton` (`fallbackHref="/payments/pagibig"`). It's an orphaned route. | **Orphan** |
| `/payments/pagibig/payments` | Renders `PagIbigReportsPage` again (comment: "stepping stone"). Reached only via a legacy redirect `/reports/pagibig/payments` → `legacyReportsRedirectTarget` builds `/payments/pagibig/payments`, which **does not add `view=payments`**, so `/payments/pagibig/payments?employerId=X` renders the *Employee List* view, not Payments. | **Duplicate render + legacy redirect quirk** |
| `/payments/contributions` | Old `Contribution Page` (`ContributionLanding` + `ContributionPaymentSummary` + `EmployerProviderLauncher`). Reachable only by URL / legacy redirect `/reports/contributions?provider=…`; nothing in the current UI links to it. It duplicates SSS/agency payments with a different, older layout. | **Legacy, unreferenced by UI** |
| `/payments/contributions/sss` · `/pagibig` · `/philhealth` | `redirect("/payments/contributions?provider=…")` | **Legacy redirects** |
| `/payments/contributions/all` | Real route: `ContributionProviderContent` in `allReportsMode` (also the SSS Contribution/New editor when the one-time create intent is set). `lib/payments.ts:56` `sssContributionNewHref` and `sssPaymentsNewReportHref(CONTRIBUTION)` target this for **New**. | **Active but a second SSS-contribution UI** alongside `/payments/sss` |
| `/payments/loans/new` | `SssReportsPage directCreateMode loanCreateMode` — the standalone Loan editor for **New** / draft resume. | **Active** |
| `/payments/loans/sss-list` | `SssLoansListClient` (admin only) — the "Loans" toolbar link on `/payments/sss?kind=LOAN`. | **Active, unshared with SSS payments UI** |

- There is also a whole **legacy `/reports/**` tree** (`app/reports/{page,sss,pagibig,philhealth,contributions}/…`) whose pages only call `redirectToPayments` → `/payments/...`. That's expected migration scaffolding, but `/reports/pagibig/payments` → `/payments/pagibig/payments` (see above) lands on the **wrong view** because the helper keeps the literal path and the component only reads `?view=`.
- `lib/payments.ts` still exports `paymentsAgencyHref(agency)` (`/payments/{agency}`) which doesn't exist for `sss` (only `/payments/sss` exists) and nothing calls it; `legacyReportsRedirectTarget` maps `/reports/sss` → `/payments/sss`, `/reports/pagibig` → `/payments/pagibig`, `/reports/philhealth` → `/payments/philhealth`, `/reports/contributions` → `/payments/contributions`, `/reports/contributions/all` → `/payments/contributions/all`. These all exist. Only `/reports/pagibig/payments` and `/reports/pagibig/loans` are questionable.

### B. Duplicate components / code doing the same job

1. **Two employer rosters + two employer endpoints**:
   - `components/payments/employer/usePaymentsEmployerProfile.ts` reads `GET /api/employers?summary=1` (and `&employerId=`).
   - `components/payments/shared/usePaymentsEmployers.ts` and `components/payments/sss/useSssPaymentsData.ts` (and `EmployerProviderLauncher.tsx:194`) all read `GET /api/reports/sss/employers?summary=1`.
   Both endpoints return the same employer list; `/payments` uses one, `/payments/sss` and the legacy Contribution page use the other.
2. **Two "previous payments" summary widgets**:
   - `components/payments/employer/EmployerPaymentSummary` / `EmployerPaymentHistorySection` (on `/payments` employer profile) fetching `?view=summary` from all three agency endpoints.
   - `components/contribution-provider/ContributionPaymentSummary.tsx` (on legacy `/payments/contributions`) fetching `?view=payments&limit=12`. Same data, different code paths.
3. **Two SSS contribution report UIs**: `/payments/sss` (`SssPaymentsListCard`, `SssPaymentsDialogs`, `useSssPaymentsData`/`Actions`, the newer one) vs `/payments/contributions/all` (`ContributionProviderContent` + `SssContributionPanel` + `SssContributionReportsTable`), plus the legacy `/payments/contributions` landing. Three ways to see SSS contribution reports.
4. **Two `PaymentsAgencyHeader` implementations** — actually one shared component, but `PaymentsLanding.tsx:55-86` hand-rolls its **own** breadcrumb + employer header (name/address/SSS number/status), duplicating `PaymentsAgencyHeader`'s markup instead of reusing it.
5. **Dead code in `components/payments/sss/`**: `PaymentsPager.tsx` and `useSssDrafts.ts` have **zero imports** anywhere (grep confirms). `paginate()` in `paymentsFilters.ts` is only used by tests and the dead pager; `SssPaymentsPage` renders all rows, so the pager is obsolete.
6. **Duplicate `BackButton` fallbacks**: `PagIbigLoansPage` → `/payments/pagibig`; `SssReportsPage` → `/payments`.
7. **`app/payments/layout.tsx` is `"use client"`** solely to clear SSS create intent — a client layout wrapping every payments page (forces a client boundary for the whole module).

---

## 2. Bugs (concrete, from code)

### High
1. **`SssPaymentsDialogs.tsx` — `onUpdate` / `onAddPayment` doesn't match admin rules.**
   - `canUpdate={canEditPayments && isSssReportPaidAndPosted(viewReport)}` — admin can only "Edit" a **paid+posted** report; an **unpaid Pending** report has no Edit path from the View dialog (that may be intended, but the Pending edit dialog in `/payments/contributions/all` allows it per the old rules — inconsistent between the two SSS UIs).
   - `onAddPayment` when `hasSssReportRecordedPayment(viewReport)` → sets `paymentUpdateTarget` → `PaymentAlreadyRecordedDialog`. When **not** recorded, it opens `openPaymentReport`. That path is OK. But `SssPaymentsDialogs` sets `onSaved={() => { setNotice("Payment details saved."); setPaymentReport(null); }}` — **`refreshRecords()` is *not* explicitly called after save**; it relies on `ListPaymentDialog` calling `refreshSssRecords` internally (`ListPaymentDialog.test` confirms `refreshSssRecords` is called). OK — not a bug. **But**: after `openPaymentReport` opens the dialog, `paymentForm` is set from the row, and `paymentReport` is the row; the `SssListPaymentDialog` receives `report={rowAsContributionReport(paymentReport)}` with `employerId: 0` (from `rowAsReport`). If the dialog posts `report` fields anywhere, `employerId: 0` would be sent. Memory note says placeholder IDs must never be posted; worth checking `ListPaymentDialog` uses only `report.id`. (Flagging for follow-up, not confirmed.)
2. **`app/payments/layout.tsx` clears the create intent whenever `pathname !== "/payments/contributions/all"`.** On `/payments/sss`, `startSssContributionCreateIntent(employerId)` in `openNewReport()` then `router.push(sssPaymentsNewReportHref(...))` → the push first triggers the **layout effect for the current path** (already `/payments/sss`, so it clears intent!) before the navigation commits? In Next App Router, the layout effect runs on the *new* path after navigation; the current path effect ran on initial mount already. So on first mount at `/payments/sss` the effect runs once and calls `clearSssContributionCreateIntent()`, which fires *after* `useEffect` of the layout on mount — **but** `openNewReport` runs later, after mount. So OK functionally. However, **the layout effect runs on every pathname change away from `/all`, including the SSR/hydration pass**, and the intent is sessionStorage — if a user reloads `/payments/sss` after clicking New but before navigation completes, the intent is lost. Low risk; note only.
3. **`PaymentsLanding.tsx` — `opened` header has no loading/not-found handling.** If `employerId` is set but the employer fetch is loading or returns 404, `employerStatus` is `"loading"`/`"not-found"` and the page renders the agency cards anyway with `providerNumber={null}` and a header showing `"Employer"` + `"—"`. There is **no "not found" message** — `employerStatus === "not-found"` is never rendered (only `employerStatus === "error"` shows a notice at line 88). A deleted/bad `employerId` shows an empty shell. Also when `employerStatus === "loading"`, the 3 `EmployerAgencyPanel`s fire their `view=summary` fetches with the id and can error before the employer resolves.
4. **`useSssPaymentsData.ts` — switching employer does not reset rows/drafts synchronously.** `rows` and `reportDrafts` keep the **previous employer's** data until the new fetch resolves; `loading` is derived from `loadedEmployerId !== selectedEmployerId` so the page shows "Loading SSS payments..." (SssPaymentsPage:195) — OK for rows. **But `reportDrafts` is not gated**: `allRows` = `[...rows, ...draftRows]` combines **old-employer rows** with **new-employer drafts** while loading; and `reportDrafts` returned is `selectedEmployerId ? reportDrafts : []` — the filtered effect only filters on `employerId` per draft line 156, but `reportDrafts` state itself still holds drafts of the previous employer until the new fetch resolves. Since the page shows loading, minor; but the `drafts` list is also used to find `draftFor(row)` while rows are stale — only after loading. Low.
5. **`useSssPaymentsData.ts:118-131` drafts fetch error is swallowed** (`catch(() => {})`) — a drafts API failure silently omits drafts with no error surfaced. Intentional per comment, but should probably show something.
6. **`useEmployerPaymentSummary` (and `usePaymentsEmployerProfile`) key-reset**: `useEmployerPaymentSummary` returns `result.key === key ? result : { key }` so it does show loading on employer change — good. But `EmployerLoanPanel` has its own state keyed by employer and derives `currentState` the same way — good. `usePaymentsEmployerProfile` — **`state` is not reset to loading when `employerId` changes to a *new* id that was previously loaded**, because the effect sets state only after fetch; the derived `employerStatus`/`employer` checks `state.employerId === employerId`, so while the new fetch is in flight it returns `"loading"` (line 83) even though `state` holds the old id — correct. OK.
7. **`PaymentsLanding.tsx:111` `onChange={() => undefined}`** — `PaymentsEmployerSelect` is used in `confirming` mode so `onChange` is never called; harmless dead prop, but misleading.
8. **`PaymentsLanding.tsx` breadcrumb "Payments" link** uses `onClick={closeEmployer}` + `href={PAYMENTS_HOME_HREF}`; if the user **middle-clicks/new-tab** opens `/payments` (fresh), fine. If JS `onClick` fires it also `router.replace("/payments")` → double navigation (Link handles it, `replace` after). Cosmetic; also **Back button** after closing via the breadcrumb: `router.replace` replaces history, so Back leaves the module instead of returning to the employer — arguably intended.
9. **`PaymentsLanding.tsx` `analyticsEmployerId` is cleared on close** — good — but `employerId` is only initialized from `initialEmployerId` **once**; navigating from `/payments?employerId=1` to `/payments?employerId=2` via a client-side link (e.g. from an agency page breadcrumb `Employer` → `/payments?employerId=2`) — since `PaymentsLanding` is the same component and `initialEmployerId` prop changes, `useState(initialId)` ignores it → **the page keeps showing employer 1**. This is a real stale-param bug for client navigations between two employer profiles. (Server navigation `router.replace`/`Link` to a different `employerId` on the same route re-renders `PaymentsLanding` with a new prop; the state was seeded in `useState`.)

### Medium
10. **`SssPaymentsPage.tsx:49` `activeYear`**: when `yearFilter === "ALL"` it picks `years[0]` (newest), but the `<select>` value is `activeYear`, and `onChange` sets `setYearFilter`. If the selected year disappears after refresh, `yearFilter` is stale and `activeYear` falls back to `years[0]` only when `"ALL"` — if `yearFilter` holds `"2024"` and 2024 rows vanish, `activeYear` stays `"2024"`, `filteredRows` is empty and the select has **no matching `<option>`** → shows blank/empty with "No contribution payments found". Should clamp `activeYear` to a year in `years`.
11. **`SssPaymentsPage.tsx:61` total** sums `Number(row.amountDue)` for **all** filtered rows including partial/unpaid — that's "Amount" column total, matches the column header. Fine. Drafts excluded — fine.
12. **`SssPaymentsPage` mobile**: `New` + tabs were rendered `sm:hidden` at line 125-136 and again `hidden sm:block` at 143-151 — the **tabs** render twice in the DOM (one block hidden by CSS). Duplicate `PaymentsEmployerTabs` instances → duplicate `role="tablist"` / `aria-label="Payment type"` in the DOM; screen readers see two tablists, and it's duplicate markup. Same for the `newReportButton` (one in the mobile row, one in the toolbar).
13. **`SssPaymentsListCard.tsx:54`** wraps desktop table in `hidden sm:flex`, and `SssPaymentsMobileList` is `sm:hidden` — both mount; table has `role="row"` with `tabIndex=0` on each row (keyboard reachable) but the **mobile list** uses `<button>` per row. Fine. However the desktop table's row `onClick` on a `role="row"` is not semantically great but acceptable.
14. **`SssPaymentsListCard` column docs stale**: comment says "Period 150 · PRN 230 · Trans Ref# 150 · Emp 80 · Pay Date 130 · Status 100 · Amount 130 / sum 970" but `SSS_PAYMENTS_MIN_WIDTH` computes 970 — comment says 970, memory says 1066 with old columns (Actions/136). Not a bug, doc drift.
15. **`EmployerPaymentHistorySection.tsx:23`** `new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" })` — `en` month for `12` is fine; but the `formatPeriodShort` import is used on mobile + desktop duplicates. OK.
16. **`EmployerLoanPanel.tsx`** validates `amountPaid` allows `""`? It rejects `amountPaid === ""`; good. It does `value.payments.slice(0, HISTORY_LIMIT)` but API `view=payments&kind=LOAN` is hard-coded `take: 8` (no `limit=12` special case, unlike CONTRIBUTION line 93) — so the employer card's Loan history silently caps at 8 from API and slices to 5. Consistent enough.
17. **`employerPaymentSummary.ts:65`** SSS paid = `Number(amountPaid) >= Number(amountDue)` using floats (`Number("1000.10")`), unlike `lib/sssReportPaymentStatus.ts` which uses integer cents. Minor precision risk for large sums; Pag-IBIG paid = amountPaid && payDate; PhilHealth = `payment !== null`. Documented, but SSS float compare is inconsistent with the server-side helper.
18. **`EmployerAgencyPanel.tsx`** — `historyState` returns `loading` when `!data`; when `employerId` changes `useEmployerPaymentSummary` returns `{ key }` (no data, no error) → loading — OK.
19. **`PaymentsEmployerSelect`**: in `confirming` mode, choosing an option calls `onDraftChange(employerId)`; `PaymentsLanding` passes `setAnalyticsEmployerId` — analytics update on stage (before OK) — that's the intended "staging updates analytics" note. But if the user **closes the dropdown without OK**, `analyticsEmployerId` stays changed while `value` (employerId) is unchanged; the "derived draft" (`draftState.source === value`) still drafts. Cosmetic.
20. **`useSssPaymentsData.ts:166`** `loading` is `Boolean(selectedEmployerId) && loadedEmployerId !== selectedEmployerId`; on **error** `loadedEmployerId` is set, so loading stops (good) and `rows=[]`. OK. But `employersLoading` fetch failure → `employer` null and `employerError` set; the page shows alert. OK.
21. **`app/payments/contributions/page.tsx:16`** validates `employerId` with `typeof employerId === "string"` only — **no `^\d+$` check** unlike `/payments/contributions/all` and `/payments`. A `?employerId=abc` passes to `ContributionLanding` → `EmployerProviderLauncher` `hasSelectedEmployer` false → silently treated as unselected. Low.
22. **`app/payments/loans/sss-list/page.tsx`** requires admin (`requireAdminSession`), but `/payments/sss` shows the **Loans** link on the Loan tab to **non-admins** too (no role check in `SssPaymentsPage.tsx:182-189`). A non-admin clicking "Loans" hits `requireAdminSession` → likely redirect/error page. **Real bug**: link is shown to users who can't access the route.
23. **`PagIbigLoansPage.tsx:108`** `BackButton fallbackHref="/payments/pagibig"` — but the page is at `/payments/pagibig/loans`, which has no `employerId` link; and the Back goes to the Employee List default, not the employer's Payments view. Also that route is orphaned (see Duplicates).
24. **`EmployerProviderLauncher.tsx:194`** fetches `/api/reports/sss/employers?summary=1` — if a user has only, say, Pag-IBIG permission (`/reports/pagibig` in accessiblePages), `hasPageAccess` allows `/payments*` if *any* `/reports/` grant exists, but this endpoint is the SSS employer endpoint (`authorizeSssReports`) — **may 401/403 for a user without SSS reports access**, breaking the legacy `/payments/contributions` page for them. Same for `useSssPaymentsData` (SSS-scoped, expected) — but `usePaymentsEmployers.ts` is described as shared for Pag-IBIG/PhilHealth yet still calls the SSS endpoint. **Permission mismatch** worth verifying.
25. **`lib/payments.ts:46` `paymentsAgencyHref`** returns `/payments/{agency}`; for `sss` that's fine, but it's unused and `paymentsAgencyLabel("pagibig")` returns `"PagIBIG"` while `employerAgencyLinks.pagibig.label` is `"PagIBIG"` and header shows `paymentsAgencyLabel` — consistent. `PAYMENTS_AGENCIES` uses `"Philhealth"` (lowercase h) and `"PagIBIG"` (no hyphen) — cosmetic label inconsistency vs `"PhilHealth"` used in `employerAgencyLinks` (`"PhilHealth"`). So header breadcrumb and panel title differ in casing: **breadcrumb shows `Philhealth`, panel `Open PhilHealth`**. Minor.
26. **`PaymentsLanding` line 92 grid**: `lg:grid-cols-2 2xl:grid-cols-3` — 3 agencies → 2+1 on lg, 3 across only ≥1536px. Probably intended.
27. **`SssPaymentsPage` `New` → `sssPaymentsNewReportHref(employerId, "LOAN")`** → `/payments/loans/new?employerId=…&kind=LOAN&from=sss-payments` — route exists. OK.
28. **`app/payments/sss/page.tsx` Suspense fallback** uses `min-h-[calc(100dvh-8.5rem)] p-4 sm:p-6` while the real page is `h-[calc(100dvh-8.5rem)] max-h-… overflow-hidden` — layout jump on hydration (fallback is `min-h`, page is `h-`). Minor.

### Low / notes
- `components/pagibig/loans/PagIbigLoansPage.tsx` uses `eslint-disable react-hooks/set-state-in-effect` twice — code smell.
- `PaymentsLanding` has `employerAddress`/`employerSssNumber` helpers in `employerProfile.ts` that are unused (it inlines `longAddress || shortAddress`).
- `ContributionProviderContent` still builds `router.push(sssPaymentsListHref(...) + "&" + params)` for reportAction — string concat; works only because `sssPaymentsListHref` always has `?employerId=…&kind=…`.
- `/payments/contributions` (legacy) still renders `PageHeader title="Contribution Page"` + old `bg-gray-50`, not the `.payments-page` surface; if it's truly retired it should `redirect` to `/payments` like `/loans` does.

---

## 3. Route map (current)

```
/payments                      → PaymentsLanding (selector+analytics | employer profile)
/payments/sss                  → SssPaymentsPage            (employerId, kind=CONTRIBUTION|LOAN)
/payments/contributions        → legacy ContributionLanding  [unlinked legacy]
/payments/contributions/sss    → redirect → /payments/contributions?provider=sss
/payments/contributions/pagibig→ redirect → /payments/contributions?provider=pagibig
/payments/contributions/philhealth → redirect → …?provider=philhealth
/payments/contributions/all    → ContributionProviderContent (all reports; SSS New editor via intent)
/payments/loans/new            → SssReportsPage directCreate loan (SSS Loan New)
/payments/loans/sss-list       → SssLoansListClient (admin only)
/payments/pagibig              → PagIbigReportsPage         (employerId, view=payments|members)
/payments/pagibig/payments     → PagIbigReportsPage again   [duplicate; legacy redirect lands here]
/payments/pagibig/loans        → PagIbigLoansPage           [orphan — nothing links to it]
/payments/philhealth           → PhilHealthReportsPage      (employerId, view=reports|employees)

Legacy /reports/* → redirect via legacyReportsRedirectTarget to /payments/*
Legacy /loans      → /payments?employerId=…
Legacy /loans/sss  → /payments/loans/sss-list
```

## Suggested priorities (no changes made yet)
1. Decide the fate of `/payments/contributions` (redirect to `/payments`?) and `/payments/pagibig/payments` (remove or make it forward `view=payments`), and link `/payments/pagibig/loans` or delete it.
2. Fix `/payments?employerId=` client-side re-seed (`PaymentsLanding` should sync `employerId` when `initialEmployerId` prop changes) + render a "not found" state.
3. Gate the SSS "Loans" link on admin (or make the route non-admin).
4. Remove the duplicated `PaymentsEmployerTabs`/`New` in `SssPaymentsPage` (single instance responsive).
5. Clamp `activeYear` when the selected year disappears.
6. Delete dead `PaymentsPager.tsx` / `useSssDrafts.ts`; unify employer roster fetching onto one endpoint.
7. Verify `PaymentsEmployers` (Pag-IBIG/PhilHealth) users hitting the SSS-scoped `/api/reports/sss/employers`.
8. Normalize agency labels (`Philhealth` vs `PhilHealth`, `PagIBIG` vs `Pag-IBIG`).

### user
### user

id like to refactor them \ organize
- use their own components route
   - sss
   - pagibig
   - philhealth

### agent

**Plan only (no `implement` verb yet — no files changed).** Proposed agency-owned layout. Current tree is already mostly agency-foldered, so the main work is: (1) a clear ownership home per agency, (2) shared shell stays in `components/payments/shared`, (3) retarget the routes so each agency has one canonical page tree, (4) move the handful of misplaced pieces.

#### Current mixed ownership
- **SSS page tree already own folder** `components/payments/sss/` (12 files) — good. But SSS *report* logic lives in `components/sss/reports/**` and `components/sss/contributions/**` (shared with the SSS editor, must stay).
- **Pag-IBIG page tree lives under `components/pagibig/contributions/PagIbigReportsPage.tsx`** + `components/pagibig/contributions/pagibig-reports/**`, and `PagIbigLoansPage` under `components/pagibig/loans/`. Not under `payments/`.
- **PhilHealth page tree lives under** `components/philhealth/contributions/PhilHealthReportsPage.tsx` + `philhealth-reports/**`. Not under `payments/`.
- **Legacy contribution landing** `components/contribution-provider/{ContributionLanding,EmployerProviderLauncher,ContributionPaymentSummary}` — provider-dispatcher folder, still wired to `/payments/contributions`.
- **Payments landing/employer** `components/payments/landing`, `components/payments/employer` — agency-agnostic (correctly stays under `payments/`).
- **Shared payments shell**: `PaymentsAgencyHeader`, `PaymentsEmployerTabs`, `PaymentsEmployerSelect`, `usePaymentsEmployers` in `components/payments/shared/`.

#### Proposed layout

```
components/payments/
├── landing/          PaymentsLanding.tsx  (+ its test)           [agency-agnostic]
├── employer/         EmployerAgencyPanel, EmployerLoanPanel,
│                     EmployerPaymentHistorySection,
│                     useEmployerPaymentSummary, employerPaymentSummary,
│                     employerAgencyLinks, employerProfile,
│                     usePaymentsEmployerProfile                    [agency-agnostic]
├── shared/           PaymentsAgencyHeader, PaymentsEmployerTabs,
│                     PaymentsEmployerSelect, usePaymentsEmployers  [cross-agency shell]
├── contributions/    ContributionLanding, EmployerProviderLauncher,
│                     ContributionPaymentSummary, types            [LEGACY — see routes]
├── sss/              SssPaymentsPage, SssPaymentsListCard,
│                     SssPaymentsMobileList, SssPaymentsDialogs,
│                     PaymentsCount, paymentsFilters, paymentsRowAdapter,
│                     useSssPaymentsData, useSssPaymentsActions,
│                     + tests                                         [exists — canonical SSS]
├── pagibig/          PagIbigReportsPage.tsx (+ pagibig-reports/**),
│                     PagIbigLoansPage.tsx  → moved from components/pagibig/
└── philhealth/       PhilHealthReportsPage.tsx (+ philhealth-reports/**)
                      → moved from components/philhealth/
```

- Keep specialist folders outside `payments/` only when shared: `components/sss/reports/**`, `components/sss/contributions/**` (used by `/payments/sss` and `/payments/contributions/all`), `components/contribution-provider/types.ts`.
- The pagibig/philhealth `pagibig-reports/` and `philhealth-reports/` subfolders move intact under their new agency folder (no internal rename; imports in `lib/pagibigEmployeeWorkflow.ts`, `lib/` tests, and app pages get updated paths).
- Per `AGENTS` rule "agency code goes under its agency folder": the agency pages belong under `components/payments/<agency>/` — so moving `PagIbigReportsPage`/`PagIbigLoansPage`/`PhilHealthReportsPage` there is consistent with the rule; `components/pagibig/` and `components/philhealth/` can then shrink to their remaining shared feature pieces (if any remain after moving).

#### Route organisation (next to each component folder)

```
app/payments/
├── page.tsx                      → PaymentsLanding
├── layout.tsx                    (client — create-intent clearing; keep or narrow)
├── sss/
│   ├── page.tsx                  → Payments/sss/SssPaymentsPage  (employerId, kind)
│   ├── new/page.tsx              → SSS Contribution New  (was /payments/contributions/all?from=sss-payments)
│   └── loans/
│       ├── new/page.tsx          → SSS Loan New          (moved from /payments/loans/new)
│       └── list/page.tsx         → SSS loans list        (moved from /payments/loans/sss-list; admin)
├── pagibig/
│   ├── page.tsx                  → Payments/pagibig/PagIbigReportsPage (view=payments|members)
│   ├── payments/page.tsx         → redirect → ../?view=payments   (keep old URL working)
│   └── loans/page.tsx            → Payments/pagibig/PagIbigLoansPage
├── philhealth/
│   └── page.tsx                  → Payments/philhealth/PhilHealthReportsPage (view=reports|employees)
└── contributions/                [legacy, decide: redirect /payments or delete]
```

- `lib/payments.ts` URL builders updated to the new agent-scoped paths (`/payments/sss/new`, `/payments/sss/loans/new`, `/payments/sss/loans/list`), and old paths (`/payments/loans/new`, `/payments/loans/sss-list`, `/payments/contributions/all`) become redirects so bookmarks/legacy `/loans`, `/reports/*` links keep working.
- Legacy `/reports/*` mapping in `legacyReportsRedirectTarget` updated for the new targets; `/reports/pagibig/payments` should map to `/payments/pagibig?view=payments` (fix the wrong-view quirk) and `/reports/pagibig/loans` to `/payments/pagibig/loans`.
- `/payments/contributions` — proposal: **redirect to `/payments`** (or keep as compatibility page only), since `/payments/sss` + `/payments/sss/new` replace it. Needs a decision before `implement`.

#### Bugs/cleanups to fold into the refactor (from audit)
- Gate the SSS "Loans" link on admin (or keep route non-admin).
- Remove duplicated `PaymentsEmployerTabs`/`New` in `SssPaymentsPage`.
- Clamp `activeYear` when the selected year disappears.
- `PaymentsLanding`: sync `employerId` when `initialEmployerId` prop changes; render `not-found` state.
- Remove dead `PaymentsPager.tsx`, `useSssDrafts.ts`.
- Unify employer roster on one endpoint (prefer `GET /api/employers?summary=1`); check Pag-IBIG/PhilHealth access to `/api/reports/sss/employers`.
- Normalise labels (`Philhealth` → `PhilHealth`, `PagIBIG` → `Pag-IBIG`).
- Fix `/reports/pagibig/payments` legacy redirect view.

#### Open questions before `todo`/`implement`
1. Move `PagIbig*` / `PhilHealth*` pages under `components/payments/{pagibig,philhealth}/` (recommended) or keep them in `components/pagibig`, `components/philhealth` and only align routes? (Changing `components/*` paths touches ~20 imports/tests; route moves alone touch ~12.)
2. Retire `/payments/contributions` (redirect to `/payments`) or leave it as-is for now?
3. Do you want the SSS Loan list and SSS Loan New moved under `/payments/sss/loans/*` (my proposal), or left under `/payments/loans/*`?
4. Should `app/payments/layout.tsx` become a server component and move the create-intent clearing into the SSS pages/child client component?

Reply with answers + `todo` / `implement` (or just the verbs) and I'll produce the checklist and apply.
### user

can you also audit the other components?
 - components\sss
 - components\pagibig
 - components\philhealth

- do we still need those?
- are they ok to move or use them in our current setup?

### agent

**Audit only (plan stage — no files changed).** Checked every file in the three folders and grepped all importers (`app/`, `components/`, `lib/`, tests).

#### Sizes
| Folder | Non-test files | Lines |
|---|---|---|
| `components/sss/reports` | 35 | 4,176 |
| `components/sss/loans` | 22 | 3,061 |
| `components/sss/contributions` | 7 | 1,062 |
| `components/pagibig/contributions` | 36 | 4,234 |
| `components/pagibig/loans` | 2 | 559 |
| `components/philhealth/contributions` | 20 | 1,797 |

---

### `components/sss` — **keep, it is live shared code**

- `sss/contributions` — used by `/payments/contributions/all` (`Content.tsx`, the SSS contribution "New" editor + all-reports list) and by the create-intent helpers (`sssContributionCreateIntent.ts`) imported by `EmployerProviderLauncher`, `SssPaymentsPage`, and `app/payments/layout.tsx`. **Still needed** as long as `/payments/contributions/all` (or its successor) exists.
- `sss/reports` — the SDK of the SSS editor: `SssReportsPage` (rendered by `/payments/loans/new`), `useSssReportData/Form`, `reportCrud`, `ListPaymentDialog`, `ListReportEditDialog`, `ViewReportModal`, payers, tables, etc. Used by **both** `/payments/sss` (`SssPaymentsDialogs`) and the editor pages. **Needed; canonical home is fine** (these are not payments-owned, they're report-editor-owned).
- `sss/loans` — 22 files; consumers are:
  - `SssLoansListClient.tsx` ← `app/payments/loans/sss-list/page.tsx` (admin loan list) **live**
  - `SssLoanReportPanel.tsx`, `SssLoanReportSnapshotEditor.tsx`, `SssProviderLoansToolbar.tsx`, `SssHistoricalLoanReports.tsx`, `SssHistoricalLoanReportDialog.tsx`, `SssLoanDetailsDialog.tsx`, `SssLoanTableData.tsx`, `useSssLoanReportPanel.ts` ← `components/loans/**` → `/loans/hdmf`, `/loans/reports`, `/loans/posted-reports` **live**
  - **Unreferenced by any app/component/lib file (only self-imports + own tests):**
    - `SssCurrentLoanPreviewAction.tsx`
    - `SssLoanReportGenerateDialog.tsx`
    - `SssLoanReportTable.tsx` (only references `SssLoanReportActionsMenu`; nothing imports it)
    - `loanRowAdapters.ts` (only its own test imports it)
    - candidate-dead: `useSssLoanReportPanel`/`SssLoanReportPanel` are used via `LoanProviderCard`/`ProviderLoansWorkspace` (keep).
  - **Verdict:** the folder is live but has ~4 dead files to delete; do **not** move it under `payments/` — it is shared by the `/loans/*` pages.
- `components/sss` overall: **keep where it is.**

### `components/pagibig` — **keep, it is live and owns the canonical Pag-IBIG page**

- `pagibig/contributions/PagIbigReportsPage.tsx` ← `app/payments/pagibig/page.tsx` and `app/payments/pagibig/payments/page.tsx` (the duplicate). `pagibig-reports/**` (hooks/dialogs/page/tables/shared/routines) is imported **only** by `PagIbigReportsPage` and its own tests. **Still needed; this *is* the Pag-IBIG payments page**, only its **location** (`components/pagibig/...`) differs from the proposed `components/payments/pagibig/`.
- `pagibig/loans/PagIbigLoansPage.tsx` ← `app/payments/pagibig/loans/page.tsx` (the orphan route). Still needed **if** you keep that route; no other consumer.
- `components/pagibig/contributions/pagibig-reports/**` is **100% internal to Pag-IBIG** (no cross-agency imports). Safe to move wholesale under `components/payments/pagibig/` if you choose; nothing else breaks except the import paths in `PagIbigReportsPage.tsx`, its tests, and `lib/pagibigEmployeeWorkflow.ts` (only a href builder, not a component import — verify).
- One shared import to check when moving: `lib/pagibigYear.ts` is imported by both `PagIbigReportsPage` (via `lib/`) — `lib/` stays, no move.

### `components/philhealth` — **keep, it is live and owns the canonical PhilHealth page**

- `philhealth/contributions/PhilHealthReportsPage.tsx` + `philhealth-reports/**` (20 files) ← only `app/payments/philhealth/page.tsx` and its tests. **Still needed.** Same story as Pag-IBIG: agency-private, safe to move wholesale to `components/payments/philhealth/` if desired.
- Cross-folder imports to watch: `PhilHealthReportsPage` imports `useDismissableMenu` from `@/components/sss/reports/shared/useDismissableMenu` (an **SSS** path relied on by PhilHealth — a cross-agency leak to clean up by moving `useDismissableMenu` into a shared location, e.g. `components/payments/shared/` or `components/ui/hooks/`).
- `ContributionReportDialog` under `components/philhealth/contributions/philhealth-reports/dialogs/` is imported by `components/sss/contributions/Content.tsx` (cross-agency leak in the other direction: SSS imports a PhilHealth dialog).

### Legacy `components/contribution-provider` & `components/loans` (context, not asked but relevant)
- `components/contribution-provider/{ContributionLanding, EmployerProviderLauncher, ContributionPaymentSummary}` are used only by `/payments/contributions` (legacy page). `EmployerProviderLauncher` is also imported by `components/loans/LoansClient.tsx` — but `LoansClient` itself is no longer rendered by any route (only `app/loans/hdmf|reports|posted-reports` remain; `app/loans/page.tsx` redirects). So `LoansClient` + the `/loans/hdmf` `ProviderLoansClient` chain is still reachable via `/loans/hdmf`.
- `components/loans/**` still hosts `/loans/hdmf`, `/loans/reports`, `/loans/posted-reports` (admin) — **still needed**, but note the posted-reports page imports `SssHistoricalLoanReports` from `components/sss/loans/`.

---

### Answer to your questions

1. **Do we still need those?** Yes — all three folders are live:
   - `components/sss`: required by `/payments/sss`, `/payments/contributions/*`, `/payments/loans/*`, and the legacy `/loans/*` pages. Only 4 files in `sss/loans` look dead (`SssCurrentLoanPreviewAction.tsx`, `SssLoanReportGenerateDialog.tsx`, `SssLoanReportTable.tsx`, `loanRowAdapters.ts`).
   - `components/pagibig`: required by `/payments/pagibig` (and its duplicate `/payments/pagibig/payments`) and `/payments/pagibig/loans`.
   - `components/philhealth`: required by `/payments/philhealth`.
2. **Are they OK to move or use in our current setup?**
   - **SSS:** do **not** move its folders under `payments/` — `sss/reports` and `sss/loans` are shared with the legacy `/loans/*` pages and the SSS editor pages; they are agency-owned, not payments-owned. Use as-is. (The `components/payments/sss/` page components already consume them.)
   - **Pag-IBIG & PhilHealth:** their `contributions/**` subtrees are agency-private (only consumed by their own page + tests), so moving them to `components/payments/pagibig/` and `components/payments/philhealth/` is **safe** and matches the "agency code under its agency folder" rule. Cost: update imports in the two page files + their tests + any `lib/` path references (grep shows none pointing at the component paths except the pages/tests). No runtime coupling to the `components/pagibig` / `components/philhealth` folder names.
   - **Two cross-agency leaks to fix during the move** (independent of which option you pick): `PhilHealthReportsPage` → `@/components/sss/reports/shared/useDismissableMenu`; `sss/contributions/Content.tsx` → `@/components/philhealth/contributions/philhealth-reports/dialogs/ContributionReportDialog`.

#### Recommendation
- Keep `components/sss/**` in place (shared, larger than payments).
- Move Pag-IBIG and PhilHealth page subtrees under `components/payments/{pagibig,philhealth}/` **only if** you want one ownership root for the Payments module; otherwise keep them where they are — the route/naming cleanup from the previous plan gives the same benefit without moving ~7k lines and ~60 files.
- Whichever path: delete the 4 dead `sss/loans` files and fix the two cross-agency imports.

Still awaiting: answers to the 4 open questions in the previous plan + `todo` / `implement` verb before any file changes.
### user

- remove dead files
- i want to move all components related to payments page (so its easy to trace)
- yes its ok to move PagIBIG and PhilHealth trees
- lets find a way to move sss too without breaking them

additional plan
 - database showing duplicates, probably migration issues last time

### agent

**Plan + DB audit (no code/schema changes yet — still planning; no `implement` verb issued).** Answers your four directives and reports the DB duplicate findings.

---

## 1. Database duplicate audit (read-only; local DB `postgresql://***@192.168.1.220:5432/hrdb_lenard_main`)

Ran a read-only script (`.agentkanban/logs/payments-duplicates-audit.mjs`). Results:

### No duplicates
- **`SssReport`** — none by `(kind, employerId, month, year)` and none by PRN. ✔
- **`PagibigReport`** — none by `(kind, employerId, month, year)`. ✔
- **`PhilHealthReport`** — none by `(employerId, month, year)`. ✔
- **`SssReportDraft` / `PagibigReportDraft`** — none. ✔
- **`employer`** — no duplicate `secDti`, no duplicate name. ✔
- **`SssLoan`** — no duplicate loan account / transaction number. ✔
- **`PagibigLoan`** — no duplicate `(employerId, applicationNo)`; `PagibigEmployeeLoan` no duplicate `(recordId, loanType)`. ✔

### Apparent duplicates that are NOT bugs
- **`SssReportEntry` by `(reportId, employeeId)`** shows 4 report pairs (12/15/16/17), but these are **distinct employees with `employeeId: null`** (e.g. EMP-00086 "Oreta, Marlon B." and EMP-00094 "Pabona, Referdo E." in report 12) — not duplicates; they are **former employees whose row was deleted/set null** (FK `onDelete: SetNull`). Verified: `employeeCode` differs, and no `employee` row exists for EMP-00086 / EMP-00088 / EMP-00094 / EMP-00105. Same-employee multiple rows in LOAN reports are **legitimate multiple loan accounts** (distinct `sssLoanId`, e.g. report 21 EMP-00063 has EL + SL accounts).
- **`PagibigEmployeeRecord` by `(employeeId, year)`** shows ~40 employees with 2–3 rows — all **different `employerId`s**, which is the real unique key `@@unique([employeeId, employerId, year])`; the DB has 684 rows / 684 distinct keys, so **no true duplicate**. ✔

### Real issues found (data, not code)
1. **`SssReportEntry` — 30 entries with `employeeId = NULL`** across CONTRIBUTION reports (EMP-00086 ×~20, EMP-00088, EMP-00094, EMP-00105, EMP-00086 repeated). They point at employees that no longer exist in `employee`. Likely cause: employees deleted after reports were created (`onDelete: SetNull` on `SssReportEntry.employee`). Not a migration issue — **expected FK behaviour**, but report views that link entries by `employeeId` show them unlinked. Decide whether to keep (snapshot data is intact: name/code/amounts are stored on the entry) or re-link if the employees were re-created under new ids.
2. **`PagibigReport` — same PIN used on two different months** (not a duplicate report, but a data rule question):
   - employer 2: `pin 725347E09765` on Nov 2025 (id 30) and Dec 2025 (id 31) — 2 different months.
   - employer 1: `pin 1127000036318` on Jan 2025 (id 54, manual) and Feb 2025 (id 56, manual) — 2 different months.
   The SSS POST route rejects duplicate PRN per employer (`SSS_REPORT_PRN_DUPLICATE`); the **Pag-IBIG POST route does not have an equivalent PIN check** (verify in `app/api/reports/pagibig/route.ts`). Potential rule gap, not a migration bug.
3. **Migration state is clean**: `prisma migrate status` → *Database schema is up to date*; 0 unfinished / 0 rolled back migrations in `_prisma_migrations`. So the duplicates are **not** from a half-applied migration. There are no DB-level unique constraints for `SssReport(kind, employerId, year, month)` / `PagibigReport(...)` in `schema.prisma` (only `@@index`), so the no-duplicate guarantee relies on app-level `pg_advisory_xact_lock` + duplicate queries in the POST handlers — which is why a missing check (Pag-IBIG PIN) could allow reuse. Recommend considering DB unique constraints if you want a hard guarantee (separate from this refactor).

> Note: the audit scripts are in `.agentkanban/logs/` (gitignored throwaway diagnostics); nothing was written to the app DB.

---

## 2. Refactor plan v2 (incorporating your answers)

### A. Dead files — remove
- `components/payments/sss/PaymentsPager.tsx`
- `components/payments/sss/useSssDrafts.ts`
- `components/sss/loans/SssCurrentLoanPreviewAction.tsx`
- `components/sss/loans/SssLoanReportGenerateDialog.tsx`
- `components/sss/loans/SssLoanReportTable.tsx`
- `components/sss/loans/loanRowAdapters.ts`
- Also: `paginate()` in `components/payments/sss/paymentsFilters.ts` + its test case in `paymentsFilters.test.ts` (only used by the dead pager). Keep the rest of `paymentsFilters.ts`.

### B. Move ALL payments-related components under `components/payments/<agency>/`

```
components/payments/
├── landing/                 (unchanged) PaymentsLanding + test
├── employer/                (unchanged) agency-agnostic employer profile + payment summary
├── shared/                  PaymentsAgencyHeader, PaymentsEmployerTabs,
│                            PaymentsEmployerSelect, usePaymentsEmployers,
│                            useDismissableMenu (moved from sss/reports/shared)
├── contributions/           (unchanged legacy ContributionLanding + EmployerProviderLauncher
│                            + ContributionPaymentSummary, if kept)
├── sss/
│   ├── <existing page files>
│   ├── contributions/       ← moved from components/sss/contributions
│   ├── loans/               ← moved from components/sss/loans (only payments-related files? see note)
│   └── reports/             ← moved from components/sss/reports
├── pagibig/
│   ├── PagIbigReportsPage.tsx + pagibig-reports/**   ← moved from components/pagibig/contributions
│   └── loans/PagIbigLoansPage.tsx                    ← moved from components/pagibig/loans
└── philhealth/
    └── PhilHealthReportsPage.tsx + philhealth-reports/**  ← moved from components/philhealth/contributions
```

**The SSS move "without breaking them"** — dependency analysis:
- `components/sss/**` is consumed by **both** the payments pages **and** the legacy `/loans/*` pages:
  - `app/loans/posted-reports/page.tsx` → `components/sss/loans/SssHistoricalLoanReports`
  - `components/loans/**` (LoanProviderCard / ProviderLoansWorkspace / LoanReportsSection) → `components/sss/loans/*` (SssLoanReportPanel, SssProviderLoansToolbar, SssLoanDetailsDialog, SssLoanTableData, useSssLoanReportPanel, SssHistoricalLoanReports, SssHistoricalLoanReportDialog) and `components/sss/reports/**` via shared helpers (`useDismissableMenu`, `format`, payers)
  - `app/payments/contributions/all` → `components/sss/contributions/Content.tsx` → `components/sss/reports/SssReportsPage` + dialogs/hooks + routines
  - `app/payments/loans/new` → `components/sss/reports/SssReportsPage`
  - `components/payments/sss/SssPaymentsDialogs` → `components/sss/reports/dialogs/{ListPaymentDialog,ListReportEditDialog,ViewReportModal,ReportDialogs}`, `lib/sssReportPaymentStatus`, `components/sss/reports/routines/reportCrud`, `shared/types`, `shared/format`.
- So the move **cannot be a pure rename** unless we also update every consumer. Two workable options:

  **Option S1 — move + update all imports (chosen approach, highest effort ~30–40 files):**
  - `git mv components/sss/{reports,loans,contributions} components/payments/sss/...`
  - Rewrite import specifiers (`@/components/sss/...` → `@/components/payments/sss/...`) in every importer: `app/payments/**`, `app/loans/posted-reports/page.tsx`, `components/loans/**`, `components/payments/**`, `lib/**` (any `@/components/sss` reference), plus the moved files' own relative imports.
  - Update `vitest`/test imports inside the moved trees (they use relative `./` mostly; check cross-folder ones).
  - No runtime behavior change; validated by `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npx vitest run`.

  **Option S2 — narrow move (lower risk):** move only the **payments-surface** SSS files (`components/sss/contributions/**` + `components/sss/reports/**`), leave `components/sss/loans/**` in place because the `/loans/*` legacy pages are the main consumer. But you asked for all payments components under one root; `components/sss/loans` is still used by `/payments/loans/sss-list` and `/payments/sss` (Loans link).

  **Recommendation:** Option S1, done in one commit-sized change with import rewrite automated by grep (`@/components/sss/` → `@/components/payments/sss/`), then run type-check/lint/tests. Re-export shim files are **not** needed because all imports are rewritten in the same change; avoid shims (they hide ownership).
- **`useDismissableMenu`** (`components/sss/reports/shared/useDismissableMenu.ts`) is imported by PhilHealth — after moving SSS under `payments/sss`, PhilHealth would import `@/components/payments/sss/reports/shared/useDismissableMenu` (a cross-agency leak). Plan: move `useDismissableMenu.ts` to `components/payments/shared/useDismissableMenu.ts` and re-point both SSS and PhilHealth.
- **`ContributionReportDialog`** (PhilHealth) imported by `components/sss/contributions/Content.tsx`: after moves both live under `components/payments/{philhealth,sss}`, still a cross-agency import. Acceptable short-term; optionally move to `components/payments/shared/` or keep as is. Flag for decision.
- **`components/contribution-provider/**`** (`EmployerProviderLauncher`, `ContributionLanding`, `ContributionPaymentSummary`, `types`) — only `/payments/contributions` (legacy) + `LoansClient` use them. Keep folder as-is (it's the provider dispatcher folder) or move under `components/payments/contributions/`. Decide.
- **`components/loans/**`** — not a payments-page component (legacy `/loans/{hdmf,reports,posted-reports}` admin pages). **Leave in place.**

### C. Routes (same as plan v1; retarget to agency trees)
- `/payments/sss` → `components/payments/sss/SssPaymentsPage` (exists; path unchanged).
- `/payments/sss/new` (new; was `/payments/contributions/all` when `from=sss-payments`).
- `/payments/sss/loans/new` (was `/payments/loans/new`), `/payments/sss/loans/list` (was `/payments/loans/sss-list`), old paths redirect.
- `/payments/pagibig` → moved `PagIbigReportsPage`; `/payments/pagibig/payments` → redirect to `?view=payments`; `/payments/pagibig/loans` → moved `PagIbigLoansPage`.
- `/payments/philhealth` → moved `PhilHealthReportsPage`.
- `/payments/contributions` → legacy; decide redirect to `/payments` or keep.
- `lib/payments.ts` href builders + `legacyReportsRedirectTarget` updated; `/reports/pagibig/payments` → `/payments/pagibig?view=payments`.
- `app/payments/layout.tsx`: make server-friendly by moving intent-clearing into a small client child/used hooks (optional; decide).

### D. Fix list folded in (from audits)
- admin-gate SSS "Loans" link; remove duplicate tabs/New in `SssPaymentsPage`; clamp `activeYear`; `PaymentsLanding` sync on `employerId` prop change + not-found state; unify employer roster to `/api/employers?summary=1` (verify Pag-IBIG/PhilHealth access; note `authorizeReports` is used, not SSS-scoped — good); normalise agency labels; remove dead files; fix `/reports/pagibig/payments` redirect; SSS paid float compare → cents (`lib/sssReportPaymentStatus`).

### E. DB follow-ups (separate from code refactor; need your go-ahead)
- Decide on **Pag-IBIG duplicate-PIN rule** (add check in `app/api/reports/pagibig/route.ts`?).
- Decide on **30 `SssReportEntry` rows with `employeeId = NULL`** (snapshot is intact; leave or re-link if employee re-created).
- Optional: add DB-level partial unique constraints for `SssReport(kind, employerId, applicableYear, applicableMonth)` and `PagibigReport(...)` to enforce what app logic already does.
- No migration is broken; `migrate status` is clean.

### Open decisions before `todo`/`implement`
1. Confirm Option S1: move `components/sss/{reports,loans,contributions}` under `components/payments/sss/` and rewrite all imports (incl. `/loans/*` consumers), or keep `components/sss/loans` in place (S2)?
2. `/payments/contributions` — redirect to `/payments` or keep?
3. Move `components/contribution-provider/**` into `components/payments/contributions/` or leave the folder?
4. Move `useDismissableMenu` to `components/payments/shared/` (recommended) and what about the PhilHealth `ContributionReportDialog` imported by SSS `Content.tsx`?
5. SSS loans routes under `/payments/sss/loans/{new,list}` (old paths redirect) — confirm.
6. DB: should I add the Pag-IBIG PIN duplicate check + fix the 30 null-`employeeId` entries, or only report them?

Once you answer these and give `todo` / `implement`, I'll write the checklist and apply the refactor.
### user

implement

### agent

**Implemented** (todo checklist: `.agentkanban/tasks/todo_20261222_payments-refactor.md`).

#### Component moves (all payments code under `components/payments/`)
- `components/sss/{contributions,loans,reports}` → `components/payments/sss/{...}`; all `@/components/sss/*` imports rewritten across `app/`, `components/`, `lib/`, tests.
- `components/pagibig/contributions/{PagIbigReportsPage.tsx,pagibig-reports/**}` → `components/payments/pagibig/`; `components/pagibig/loans/PagIbigLoansPage.tsx` → `components/payments/pagibig/loans/` (`EmployeePagIbigLoansPage.tsx` kept in `components/pagibig/loans/` — employee profile, not payments).
- `components/philhealth/contributions/{PhilHealthReportsPage.tsx,philhealth-reports/**}` → `components/payments/philhealth/`.
- `components/contribution-provider/**` → `components/payments/contributions/`.
- `useDismissableMenu` → `hooks/useDismissableMenu.ts` (shared by SSS + PhilHealth).
- Removed empty `components/sss`, `components/philhealth`, `components/pagibig/contributions`.

#### Dead files removed
`components/payments/sss/PaymentsPager.tsx`, `useSssDrafts.ts`; `components/payments/sss/loans/{SssCurrentLoanPreviewAction,SssLoanReportGenerateDialog}.tsx`, `loanRowAdapters.ts`; `paginate()` + its test in `paymentsFilters`.
- Correction: `SssLoanReportTable.tsx` was **restored** (`git checkout`) — it is live (imported by `components/loans/LoanReportList.tsx`).

#### Routes
- New `/payments/sss/new` (SSS Contribution editor + all-reports list, was `/payments/contributions/all?provider=sss`).
- `/payments/contributions/all` now redirects: SSS → `/payments/sss/new`; other providers → `/payments`.
- `/payments/sss/loans/new` and `/payments/sss/loans/list` (copied from old pages, imports fixed); `/payments/loans/new` & `/payments/loans/sss-list` now redirect preserving query.
- `/payments/pagibig/payments` now redirects to `/payments/pagibig?view=payments`.
- `lib/payments.ts`: `sssContributionNewHref` → `/payments/sss/new`; `sssPaymentsNewReportHref(LOAN)` → `/payments/sss/loans/new`; `legacyReportsRedirectTarget("/reports/pagibig/payments")` → `/payments/pagibig?view=payments`; labels → `Pag-IBIG` / `PhilHealth`.
- `lib/sssLoanEmployeeWorkflow.ts`: `SSS_LOAN_LIST_PATH = "/payments/sss/loans/list"`.
- `app/payments/layout.tsx`: keeps create intent on both `/payments/sss/new` and legacy `/payments/contributions/all`.
- `EmployerProviderLauncher`: SSS "View" → `/payments/sss/new`.
- `AppShell`, `app/actions/loans.ts`, `app/loans/sss/page.tsx`: loan-list path updated.

#### Bug fixes folded in
- SSS Loans toolbar link is admin-only (`data.canEditPayments`).
- `SssPaymentsPage`: single `PaymentsEmployerTabs` + single New button (was duplicated mobile/desktop); `activeYear` clamps to available years.
- `PaymentsLanding`: re-seeds `employerId` when `?employerId=` changes client-side; shows "employer not found" notice; `onChange` wired.
- `employerPaymentSummary`: SSS paid check uses cents-based `isSssReportPaid`.
- `usePaymentsEmployers`: reads `/api/employers?summary=1`.
- `/payments/contributions`: validates numeric `employerId`; `/payments/sss` Suspense fallback matches page frame.
- `employerAgencyLinks.pagibig.label` → `Pag-IBIG`.

#### DB
No schema/data changes. Audit: no true duplicate reports/drafts; `SssReportEntry` pairs = null-`employeeId` former employees + multi-loan entries; `PagibigEmployeeRecord` = per-employer rows. Pag-IBIG PIN reuse across months exists for manual reports — a uniqueness check would reject that legitimate flow, so **not** added (flagged as product decision).

#### Verification
- `npx tsc --noEmit` → clean.
- `npm run test` → 0 fail.
- `npx vitest run` → 43 files / 235 tests passed (updated `SssPaymentsPage`, `SssLoansListClient`, `EmployerProviderLauncher`, `LoanProviderCard`, `lib/payments`, `lib/sssLoanEmployeeWorkflow` tests).
- `npm run lint` → only pre-existing warnings in touched files (set-state-in-effect / unused vars); lint errors in repo are pre-existing `.kilo/worktrees` + `.agentkanban/logs` scratch files.
- Dev server (running on :3000) — new/legacy routes respond (307 to login unauthenticated, no compile errors in log).
- `npm run build` not run: blocked because the dev server holds port 3000 (`scripts/check-port-free.mjs`).
- Updated `TECHNICAL.md` (repository layout + new "Payments module refactor (2026-12-22)" section) and `.agentkanban/memory.md`.

### user
