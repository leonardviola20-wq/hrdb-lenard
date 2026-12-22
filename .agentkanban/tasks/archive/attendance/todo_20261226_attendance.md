---
title: Attendance page audit follow-ups
lane: todo
created: 2026-12-26T10:30:39.000Z
updated: 2026-12-26T10:30:39.000Z
description: Todo checklist for the attendance page audit fixes.
---

# Iteration 1

- [x] Remove unused imports (`formatTime`, `isDateText`) from app/attendance/page.tsx
- [x] Reuse `AttendanceEmployee` / `AttendeePunch` / `AttendanceListRow` types from lib/attendanceReport.ts instead of local duplicates
- [x] Add rate limiting to POST and DELETE /api/attendance (rule §4) using checkRateLimit + getClientIp
- [x] Return unmatched biometric numbers from uploads (page currently ignores the API field)
- [x] Fix range-report Go/restore racing extra daily fetch: only change the daily date when needed, and keep range errors separate
- [x] Refresh range report using the generated range (not transient input state) after upload/delete
- [x] Add Escape-to-close and initial focus for upload notice and delete-confirm dialogs
- [x] Label the action column in the attendance grid header for screen readers
- [x] Use consistent duration formatting in the list (formatDurationClock) and label empty/loading text with sufficient contrast
- [x] Update TECHNICAL.md and .agentkanban/memory.md

# Iteration 2

- [x] Move report math (punch mapping, totals, range merge, branch filter, pagination, print-all items) into `lib/attendanceReport.ts`
- [x] Add unit tests for the new pure helpers (9 tests) — `npm run test` passes (427 total)
- [x] Move stateful fetching/restore/refresh/backup/delete into `components/attendance/hooks/useAttendanceReport.ts`
- [x] Move sequential upload + unmatched notice into `components/attendance/hooks/useAttendanceUpload.ts`
- [x] Extract `useAttendanceDialog` for Escape + initial focus; extract `AttendanceList` and `AttendanceDialogs`
- [x] Replace the pagination-reset effect with render-time clamping (`react-hooks/set-state-in-effect` errors gone)
- [x] Keep `AttendancePrintReport` rendering `AttendancePrintRow` from the shared module
- [x] Verified: `npx tsc --noEmit` clean; eslint clean on all changed files; `npm run test` 427 pass; `npx vitest run` 234 pass; attendance page renders desktop + 390px mobile
- [x] Update TECHNICAL.md and memory.md
