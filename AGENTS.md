<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN AGENT KANBAN — DO NOT EDIT THIS SECTION -->
## Agent Kanban

Read `.agentkanban/INSTRUCTION.md` for task workflow rules.
Read `.agentkanban/memory.md` for project context.

If a task file (`.agentkanban/tasks/**/*.md`) was referenced earlier in this conversation, re-read it before responding and always respond in and at the end the task file.
<!-- END AGENT KANBAN -->

---

# Project Rules — hrdb-lenard

You are an expert full-stack developer working on this **single Next.js full-stack application**. There is no separate Python backend, microservice, or `src/` wrapper. Everything below describes **this** repository, not a generic template. When a rule and the code disagree, read the code (`TECHNICAL.md`, `.agentkanban/memory.md`) and say so instead of inventing a structure.

## 1. Workflow gate (read this first)

1. **Agent Kanban verbs drive the work.** `plan` / `todo` / `implement` (aliases `p`, `t`, `i`) arrive from the user in the task file. Do **not** write code, files, TODOs, or run migrations unless the user issued `implement`. Plan and todo phases are text only.
2. Confirm which `.agentkanban/tasks/task_*.md` file you are in at the start of every response, append (never edit) entries, and answer in the task file.
3. Read `.agentkanban/memory.md` and the relevant section of `TECHNICAL.md` before touching a feature. Update **both** when behavior changes.
4. Do not run Git commands or commit unless explicitly instructed; state the exact command and purpose and wait for approval.
5. Never invent tooling. If a new dependency, service, or database is genuinely required, ask first and record the decision in `TECHNICAL.md`.

## 2. Stack and hard facts

- **TypeScript + React 19 + Next.js 16 App Router**, Tailwind CSS v4 (`@import "tailwindcss"` and `@theme` in `app/globals.css` — **there is no `tailwind.config.ts`**), ESLint 9 flat config (`eslint.config.mjs`), PostgreSQL via Prisma 5.22.
- Root-level `app/`, `components/`, `lib/`, `prisma/`, `scripts/`, `types/`. No `src/`.
- Path alias `@/*` → repo root; `@prisma/client` is aliased to `./prisma/generated/client` in `tsconfig.json`.
- `tsconfig` has `strict: true`. Do not weaken it.
- Auth cookie is `token` (JWT). `proxy.ts` is the Next.js middleware (Next renamed middleware to proxy) and only gates **pages**; API routes check auth themselves.
- Server-side session: `getAuthenticatedSession(req)` / `getAuthenticatedUserId(req)` from `lib/auth.ts`. Page access: `hasPageAccess` / `canViewPage` / `PAGE_ACCESS_OPTIONS` from `lib/pageAccess.ts`. Session lifetimes: `lib/sessionIdle.ts` (role idle timeout + 12-hour hard cap, never redefine them).
- Commands: `npm run dev` (runs `prisma:generate:sss` first), `npm run build`, `npm run lint` (plain ESLint, not `next lint`), `npm run test` (node test runner over `lib/**/*.test.ts`), `npx tsc --noEmit`, component tests via `npx vitest run` (`components/**/*.test.tsx`).

## 3. Prisma and databases

- Schema source of truth: `prisma/schema.prisma` **plus** `prisma/sss-contributions/schema.prisma`, `prisma/sss-loans/schema.prisma`, `prisma/sss-reports/schema.prisma`. Four databases: central HR (`DATABASE_URL`) and the SSS reporting databases (`SSS_CONTRIBUTIONS_DATABASE_URL`, `SSS_LOANS_DATABASE_URL`).
- The schema is split across databases **on purpose**. Do not move SSS report/loan tables into the central schema or merge clients.
- Client usage: central data → `prisma` from `@/lib/prisma`. SSS reporting data → `getSssContributionsPrisma()` / `getSssLoansPrisma()` / `getSssLoanReportsPrisma()` from `@/lib/sssReportPrisma`. **Never** `import { PrismaClient } from "@prisma/client"` in app code.
- Schema change: edit the schema → `npx prisma migrate dev --name <snake_case_name>` in the correct schema directory → `npx prisma generate …` → **always** run `npm run prisma:generate:sss`. That script also patches `prisma/generated/**` with `turbopackIgnore` hints (`scripts/turbopack-ignore-generated-prisma.mjs`); skipping it re-inflates the Turbopack bundle.
- `prisma/generated/**` is generated. Never hand-edit; never commit the SSS generated clients (gitignored).
- `prisma contract emit` generates Prisma contracts — run it after schema changes.
- Duplicate/concurrency guards: `prisma.$transaction` + `pg_advisory_xact_lock` (see `app/api/grab-sales/route.ts`). Follow that pattern for date+scope uniqueness.
- Money: store and compare using `Prisma.Decimal` / integer cents. Never accumulate floats for currency.
- Dates: business dates are **date-only** values stored at midnight PH local time. Convert with explicit `+08:00` handling and serialize back to `YYYY-MM-DD` (see `grabSaleDateOnly`). Never `new Date("YYYY-MM-DD")` for a business day.
- Never run destructive SQL (`DROP`, `TRUNCATE`, bulk `DELETE`) without explicit confirmation. `.gitignore` excludes `*.dump` — dumps contain production data.

## 4. API route handlers

- All API routes live under `app/api/**/route.ts`. They must:
  1. Authenticate with `getAuthenticatedSession` / a `lib/*Access.ts` helper;
  2. Authorize server-side for non-admins (check `accessiblePages`, do not trust `proxy.ts`);
  3. Validate and coerce input (`req.json().catch(() => null)`, numeric/date checks);
  4. Return `{ error: string }` with `400` (validation), `401`, `403`, `404`, `409` (conflict), `429` (rate limit + `Retry-After`), `500` — and log the real error with `console.error`;
  5. Use `checkRateLimit` + `getClientIp` from `lib/rateLimit.ts` on auth, registration, chat, and any write endpoint that a user can spam.
- Money math and rules belong in `lib/` modules (e.g. `lib/grab-sales.ts`), not inline in the handler. The handler takes `Number(decimal)` when serializing and `new Prisma.Decimal(...)` when writing.
- Server Actions (`app/actions/*.ts`) are used in a few places; keep them thin and reuse the same validators and access helpers.

## 5. Frontend boundaries

- Most feature pages are `"use client"` because the app is client-driven; they fetch through the authenticated `app/api/**` handlers. Add `"use client"` only when state, effects, browser APIs, or handlers are needed.
- Server components may query Prisma directly through `lib/` helpers. Do **not** add a new `/api/` route just to proxy data that a server component could read itself.
- Pages that call `useSearchParams()` must be wrapped in a `Suspense` boundary (see `app/reports/sss/page.tsx`); otherwise production prerendering fails.
- Use `loading.tsx` / `error.tsx` where the existing routing section already has them (`app/purchasing/**`). For other pages, match the page's existing loading/error behavior; don't invent a new pattern per page.
- Layout-level UI (shell, sidebar, session idle, nav history) lives in `components/app-shell/` — used by the root layout only. Public routes are outside the AppShell.

## 6. Component layout (agency-first)

```
components/
├── sss/{contributions,loans,reports}/       SSS feature code
├── pagibig/{contributions,loans}/           Pag-IBIG feature code
├── philhealth/contributions/                PhilHealth (no loans)
├── app-shell/                               AppShell, SessionIdleController, nav history
├── ui/                                      primitives only, zero business logic
│   └── PageHeader, BackButton, ScrollableListTable, HistoryBackLink
├── contribution-provider/                   only multi-provider dispatchers
├── loans/                                   provider-neutral loan shell + tables
└── attendance/ employees/ dashboard/ contacts/ tasks/ reports-dashboard/ chat/ purchasing/ grab-sales/ payments/
```

- No loose files directly in `components/`; every component lives in a folder.
- Agency code goes under its agency folder. If it genuinely branches on provider, it goes in `contribution-provider/`.
- Route-private components go in `app/<route>/_components/`; route-private hooks in `app/<route>/_hooks/` (existing example: `app/employees/_hooks/useEmployeeDirectory.ts`, `app/employees/[id]/pagibig-loans/_components/`).
- Shared feature hooks/helpers live in `components/<feature>/hooks/` and `components/<feature>/<feature>-reports/{page,shared,tables,dialogs,index.ts}` — reuse them before creating a new parallel structure. `types/` holds only cross-cutting types (currently `types/philHealthTypes.ts`); feature types live beside the feature.

## 7. Size budget and "known debt"

- Target: a `.tsx` component ≤ ~150 lines with a single responsibility. Split into sub-components, hooks, and `lib/` helpers rather than growing a file.
- **Do not add to these pages without an extraction plan** — they exceed budget and splitting is planned work, not done work:
  `app/employees/page.tsx` (~1000), `app/tasks/page.tsx` (~800), `app/dashboard/page.tsx` (~500), `app/attendance/page.tsx` (~490), `app/contacts/page.tsx` (~440).
- New state, handlers, and formatted values for these pages go into `app/<route>/_hooks/` or tested `lib/` modules.
- `components/pagibig/contributions/PagIbigReportsPage.tsx` (~325 lines) is the Pag-IBIG entry point; new logic belongs in `pagibig-reports/hooks/`, `pagibig-reports/page/`, or `lib/` — keep the page thin.
- Rows/adapters that turn a list row into a saved report shape (e.g. `components/sss/reports/routines/listReportAdapter.ts`) must never post placeholder IDs back to the API.

## 8. UI, Tailwind, and accessibility

- Utility classes in order: layout → sizing → spacing → typography → color. Avoid raw CSS and `style` attributes; the exception is a documented AppShell-wide invariant in `app/globals.css` or third-party overrides.
- Dark mode is **not configured** (no `.dark` variant). Do not add `dark:` classes speculatively.
- **Contrast (mandatory):** readable text uses `text-slate-900` (primary/headings) and `text-slate-700` or darker (body/table). `text-slate-400/500/600` and gray equivalents are not used for required content. `app/globals.css` remaps them, but do not rely on that — write the correct class.
- **Page cards** fill the AppShell width and stay left-aligned; no `max-w-*` / `mx-auto` on page-level roots (globals.css normalizes the survivors). Dialogs, alert dialogs, and popups may keep intentional width caps.
- **`PageHeader`** keeps its `mb-4` gap; a page adjusts its own first element, not `PageHeader`.
- **Reuse the existing primitives:** `PageHeader`, `BackButton`, `ScrollableListTable`, `HistoryBackLink`, `components/useAutoDismissNotice.ts` (3-second success notices), and the `benefit-report-*` / `.page-header-surface` primitives in `app/globals.css`. Reuse beats restyle.
- **Accessibility:** icon-only buttons need `aria-label` + `title`; dialogs use `role="dialog"`/`role="alertdialog"` with a label; menus close on selection, outside click, and Escape; interactive lists stay keyboard reachable. Follow the existing components rather than inventing markup.
- Status colors are semantic (violet primary actions, amber pending/due, blue view/info, rose destructive). Keep the established palette per feature.

## 9. Mobile (mandatory, every UI change)

- Check at ≈390px **and** desktop before calling work done.
- **List cards on mobile:** ask the user which treatment to use (horizontal scroll / stacked rows / hide low-priority columns below `sm`/`md`), record the answer in the task file, verify with a screenshot.
- **Internally scrolling list card:** set both `h-[calc(100dvh-…)]` **and** `max-h-[calc(100dvh-…)]` (including `md:` variants) on the page frame.
- **Tables:** pass `contentStyle={{ minWidth: N }}` to `ScrollableListTable`; a Tailwind `min-w-*` loses to the global `.list-card-table-content { min-width: 100% }`.
- **Return state:** backward navigation (breadcrumb, Back button, post-save redirect) must carry the meaningful state (at minimum the selected employer or filter) in the URL or `appNavigationHistory` (`lib/appNavigationHistory.ts`) so the user lands where they left.

## 10. TypeScript style

- No `any`; no `as unknown as`; no `@ts-ignore` / `@ts-expect-error` without a comment explaining why.
- Avoid non-null assertions. The only accepted one is `process.env.X!` where the value is required at runtime (already used for `JWT_SECRET`).
- Use `import type` for type-only imports. Prefer discriminated unions over boolean flag clusters.
- Put pure business logic in `lib/<feature>.ts` with a sibling `lib/<feature>.test.ts`; keep components thin and `hooks/` for stateful browser logic.
- Naming: `useXxx` hooks, `*.test.ts` / `*.test.tsx`, `_components`/`_hooks` for route-private, `lib/<feature>.ts` for shared logic.

## 11. Testing

- `npm run test` → `tsx --test "lib/**/*.test.ts"`. Put **pure** logic tests there. Do not import React in `lib/` tests.
- `npx vitest run` → `components/**/*.test.tsx` (jsdom + Testing Library). Put component behavior and hook tests there.
- Before finishing any change: `npm run lint` and `npx tsc --noEmit`; run `npm run test` when `lib/` changed and `npx vitest run` when `components/` changed.
- API/DB work: verify against the running dev server (`npm run dev` with a reachable PostgreSQL and the SSS database URLs). Ask the user to start the DB/services if needed.

## 12. Change discipline

- Smallest change that solves the task. No drive-by refactors, no unrelated file rewrites, no reformatting of files you only touched one line in.
- Do not leave scratch artifacts at the repo root (`*_old.txt`, `dialog_part*.txt`, `migration_output.txt`, `next.config.ts2.txt`, `qa-*.mjs`, `*.dump`). Use `.agentkanban/logs/` for throwaway diagnostics; `scripts/` only for scripts that are actually part of the build or a documented import/export procedure.
- Update `TECHNICAL.md` and `.agentkanban/memory.md` in the same change that alters behavior, and record any deviation from the plan in the task file.
- Never commit `.env*`, dumps, generated clients, `.next/`, or build output.
