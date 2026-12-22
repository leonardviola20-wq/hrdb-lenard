import assert from "node:assert/strict";
import { test } from "node:test";
import {
  attendanceMinutes,
  buildAttendancePrintRows,
  buildDailyAttendanceRows,
  buildPrintAllItems,
  buildRangeAttendanceRows,
  collectAttendanceBranches,
  dateList,
  filterAttendanceRowsByBranch,
  formatTime,
  isDateText,
  localDateValue,
  localMonthStart,
  paginateAttendanceRows,
  sortAttendanceRows,
  type AttendanceEmployee,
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

const employee = (over: Partial<AttendanceEmployee> & { id: number }): AttendanceEmployee => ({
  firstName: "A",
  middleName: null,
  lastName: "Zed",
  biometricNo: null,
  photoUrl: null,
  branch: null,
  position: null,
  status: null,
  employer: null,
  attendance: null,
  ...over,
});

const day = (date: string, punches: string[], over: Partial<NonNullable<AttendanceEmployee["attendance"]>> = {}) => ({
  date,
  timeIn: punches[0] ?? null,
  timeOut: punches.length > 1 ? punches[punches.length - 1] : null,
  punches: punches.map((time) => ({ time, deviceNumber: "1", branch: "Main" })),
  ...over,
});

test("dateList spans an inclusive range", () => {
  assert.deepEqual(dateList("2024-02-28", "2024-03-01"), ["2024-02-28", "2024-02-29", "2024-03-01"]);
  assert.deepEqual(dateList("2024-03-02", "2024-03-01"), []);
});

test("buildAttendancePrintRows maps 2, 3, 5 and 6 punches to the right columns", () => {
  const two = buildAttendancePrintRows([{ attendance: day("2024-03-01", ["08:00", "17:00"]) }], "2024-03-01", "2024-03-01")[0];
  assert.equal(two.timeIn, "08:00");
  assert.equal(two.timeOut, "17:00");
  assert.equal(two.minutes, 9 * 60);

  const three = buildAttendancePrintRows([{ attendance: day("2024-03-02", ["08:00", "12:00", "13:00"]) }], "2024-03-02", "2024-03-02")[0];
  assert.equal(three.breakOut, "12:00");
  assert.equal(three.breakIn, "13:00");
  assert.equal(three.timeOut, "");
  assert.equal(three.minutes, 4 * 60);

  const six = buildAttendancePrintRows(
    [{ attendance: day("2024-03-03", ["08:00", "12:00", "13:00", "17:00", "18:00", "20:00"]) }],
    "2024-03-03",
    "2024-03-03",
  )[0];
  assert.equal(six.breakOut, "12:00");
  assert.equal(six.timeOut, "17:00");
  assert.equal(six.otIn, "18:00");
  assert.equal(six.otOut, "20:00");
  assert.equal(six.minutes, 4 * 60 + 4 * 60 + 2 * 60);
});

test("buildAttendancePrintRows fills dates without attendance and dedupes close punches", () => {
  const rows = buildAttendancePrintRows(
    [{ attendance: day("2024-03-01", ["08:00", "08:05", "17:00"]) }],
    "2024-03-01",
    "2024-03-02",
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[1].minutes, null);
  assert.equal(rows[0].minutes, 9 * 60);
});

test("attendanceMinutes returns null without attendance and matches the report", () => {
  assert.equal(attendanceMinutes(null), null);
  assert.equal(attendanceMinutes(day("2024-03-01", ["08:00", "17:00"])), 9 * 60);
});

test("buildRangeAttendanceRows merges days per employee and sorts by name", () => {
  const records = [
    employee({ id: 1, lastName: "Cruz", attendance: day("2024-03-01", ["08:00", "12:00"]) }),
    employee({ id: 1, lastName: "Cruz", attendance: day("2024-03-02", ["08:00", "17:00"]) }),
    employee({ id: 2, lastName: "Abad", attendance: null }),
  ];
  const rows = buildRangeAttendanceRows(records);
  assert.deepEqual(rows.map((r) => r.id), [2, 1]);
  assert.equal(rows[0].totalMinutes, null);
  assert.equal(rows[1].totalMinutes, 4 * 60 + 9 * 60);
  assert.equal(rows[1].hasPunches, true);
});

test("buildDailyAttendanceRows carries day totals", () => {
  const rows = buildDailyAttendanceRows([
    employee({ id: 1, attendance: day("2024-03-01", ["08:00", "17:00"]) }),
    employee({ id: 2, attendance: null }),
  ]);
  assert.equal(rows[0].totalMinutes, 9 * 60);
  assert.equal(rows[0].hasPunches, true);
  assert.equal(rows[1].totalMinutes, null);
  assert.equal(rows[1].hasPunches, false);
});

test("collectAttendanceBranches and filterAttendanceRowsByBranch", () => {
  const rows = [
    row({ id: 1, lastName: "A", branch: "Main" }),
    row({ id: 2, lastName: "B", branch: "Arya 2" }),
    row({ id: 3, lastName: "C", branch: "Main" }),
    row({ id: 4, lastName: "D", branch: null }),
  ];
  assert.deepEqual(collectAttendanceBranches(rows), ["Arya 2", "Main"]);
  assert.deepEqual(filterAttendanceRowsByBranch(rows, "Main").map((r) => r.id), [1, 3]);
  assert.equal(filterAttendanceRowsByBranch(rows, "").length, 4);
});

test("paginateAttendanceRows clamps the page and reports boundaries", () => {
  const rows = Array.from({ length: 12 }, (_, index) => row({ id: index + 1, lastName: `E${index}` }));
  const first = paginateAttendanceRows(rows, 1, 11);
  assert.equal(first.page, 1);
  assert.equal(first.pageCount, 2);
  assert.equal(first.first, 1);
  assert.equal(first.last, 11);
  const cramped = paginateAttendanceRows(rows, 99, 11);
  assert.equal(cramped.page, 2);
  assert.equal(cramped.visible.length, 1);
  const empty = paginateAttendanceRows([], 1, 11);
  assert.equal(empty.first, 0);
  assert.equal(empty.last, 0);
  assert.equal(empty.total, 0);
});

test("buildPrintAllItems groups range records per employee and falls back to daily", () => {
  const day1 = employee({ id: 1, lastName: "Cruz", attendance: day("2024-03-01", ["08:00", "12:00"]) });
  const day2 = employee({ id: 1, lastName: "Cruz", attendance: day("2024-03-02", ["08:00", "17:00"]) });
  const range = buildRangeAttendanceRows([day1, day2]);
  const items = buildPrintAllItems([day1, day2], range, []);
  assert.equal(items.length, 1);
  assert.equal(items[0].records.length, 2);
  const daily = buildPrintAllItems(null, null, [row({ id: 9, lastName: "Solo" })]);
  assert.equal(daily.length, 1);
  assert.deepEqual(daily[0].records.map((r) => r.id), [9]);
});
