import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatTime,
  isDateText,
  localDateValue,
  localMonthStart,
  sortAttendanceRows,
  type AttendanceListRow,
} from "./attendanceReport";

const row = (over: Partial<AttendanceListRow> & { id: number; lastName: string }): AttendanceListRow => {
  const base: AttendanceListRow = {
    id: over.id,
    firstName: "A",
    middleName: null,
    lastName: over.lastName,
    biometricNo: null,
    photoUrl: null,
    branch: null,
    position: null,
    status: null,
    employer: null,
    attendance: null,
    totalMinutes: null,
    hasPunches: false,
  };
  return { ...base, ...over };
};

test("formatTime renders 12-hour clock", () => {
  assert.equal(formatTime("08:05"), "8:05 AM");
  assert.equal(formatTime("13:45"), "1:45 PM");
  assert.equal(formatTime("00:30"), "12:30 AM");
  assert.equal(formatTime("12:00"), "12:00 PM");
  assert.equal(formatTime(null), "—");
  assert.equal(formatTime(""), "—");
});

test("localDateValue and localMonthStart use local time", () => {
  assert.equal(localDateValue(new Date(2024, 0, 5)), "2024-01-05");
  assert.equal(localDateValue(new Date(2024, 11, 31)), "2024-12-31");
  assert.equal(localMonthStart(new Date(2024, 6, 19)), "2024-07-01");
});

test("isDateText accepts only real yyyy-mm-dd strings", () => {
  assert.equal(isDateText("2024-01-05"), true);
  assert.equal(isDateText("2024-1-5"), false);
  assert.equal(isDateText(20240105), false);
  assert.equal(isDateText(null), false);
});

test("sortAttendanceRows sorts by name without mutating the input", () => {
  const rows = [
    row({ id: 1, lastName: "Cruz", firstName: "B" }),
    row({ id: 2, lastName: "Abad", firstName: "A" }),
    row({ id: 3, lastName: "Cruz", firstName: "A" }),
  ];
  const sorted = sortAttendanceRows(rows, { column: "name", direction: "asc" });
  assert.deepEqual(sorted.map((r) => r.id), [2, 3, 1]);
  assert.deepEqual(rows.map((r) => r.id), [1, 2, 3], "input must not be mutated");
});

test("sortAttendanceRows reverses with direction desc", () => {
  const rows = [row({ id: 1, lastName: "Abad" }), row({ id: 2, lastName: "Cruz" })];
  assert.deepEqual(
    sortAttendanceRows(rows, { column: "name", direction: "desc" }).map((r) => r.id),
    [2, 1],
  );
});

test("sortAttendanceRows pushes blank values to the end regardless of direction", () => {
  const rows = [
    row({ id: 1, lastName: "A", biometricNo: null }),
    row({ id: 2, lastName: "B", biometricNo: "123" }),
  ];
  assert.deepEqual(
    sortAttendanceRows(rows, { column: "biometricNo", direction: "asc" }).map((r) => r.id),
    [2, 1],
  );
});

test("sortAttendanceRows compares biometric numbers numerically", () => {
  const rows = [
    row({ id: 1, lastName: "A", biometricNo: "10" }),
    row({ id: 2, lastName: "B", biometricNo: "9" }),
  ];
  assert.deepEqual(
    sortAttendanceRows(rows, { column: "biometricNo", direction: "asc" }).map((r) => r.id),
    [2, 1],
  );
});

test("sortAttendanceRows orders totalMinutes NULL last and respects direction", () => {
  const rows = [
    row({ id: 1, lastName: "A", totalMinutes: 30 }),
    row({ id: 2, lastName: "B", totalMinutes: null }),
    row({ id: 3, lastName: "C", totalMinutes: 10 }),
  ];
  assert.deepEqual(
    sortAttendanceRows(rows, { column: "totalMinutes", direction: "asc" }).map((r) => r.id),
    [3, 1, 2],
  );
  assert.deepEqual(
    sortAttendanceRows(rows, { column: "totalMinutes", direction: "desc" }).map((r) => r.id),
    [1, 3, 2],
  );
});
