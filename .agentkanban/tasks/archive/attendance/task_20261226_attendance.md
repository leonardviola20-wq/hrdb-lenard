
proceed with refactoring carefully

### agent

Refactored the attendance page into pure logic + hooks + presentational components.

- **`lib/attendanceReport.ts`** now owns the report math (was split between the page and the print component): `buildAttendancePrintRows`, `attendanceMinutes`, `buildDailyAttendanceRows`, `buildRangeAttendanceRows`, `collectAttendanceBranches`, `filterAttendanceRowsByBranch`, `paginateAttendanceRows`, `buildPrintAllItems`, plus exported `AttendanceDay`/`AttendancePrintRow`/`AttendancePagination`/`PrintAllItem` types. 9 new unit tests in `lib/attendanceReport.test.ts`.
- **`components/attendance/hooks/useAttendanceReport.ts`** — stateful data lifecycle: daily/range fetching with monotonic request-id guards, saved-range restore, silent daily sync, refresh, backup, delete, derived sorted rows and pagination. Pagination is clamped at render instead of reset in an effect, which removed the two pre-existing `react-hooks/set-state-in-effect` lint errors.
- **`components/attendance/hooks/useAttendanceUpload.ts`** — sequential multi-file upload, reload of visible reports, unmatched-biometric notice.
- **`components/attendance/hooks/useAttendanceDialog.ts`** — shared Escape-to-close + initial focus for alert dialogs.
- **`components/attendance/AttendanceList.tsx`** and **`AttendanceDialogs.tsx`** — presentational grid and dialogs.
- **`app/attendance/page.tsx`** is now a thin composition (~230 lines).
- **`components/attendance/AttendancePrintReport.tsx`** renders `AttendancePrintRow` from the shared module; the duplicated local math and `attendanceMinutes` re-export were removed.

Verified: `npx tsc --noEmit` clean; eslint clean on all changed files (only the pre-existing `<img>` warning in the print sheet remains); `npm run test` 427 pass / 1 skipped / 0 fail; `npx vitest run` 234 pass; loaded `/attendance` in the browser at desktop + 390px mobile — no console errors, 11 rows rendered, toolbar/list layout intact on both widths.

Deviations: none from the plan beyond moving the upload code into its own hook (kept `useAttendanceReport` under the size budget).

### user
