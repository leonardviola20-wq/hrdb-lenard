/**
 * Pure helpers for the attendance report page.
 *
 * Previously declared inside app/attendance/page.tsx. The sorting and date logic had no
 * tests, which is the part most likely to break silently.
 */

export type AttendeePunch = { time: string; deviceNumber: string; branch: string };

export type AttendanceDay = {
  date: string;
  timeIn: string | null;
  timeOut: string | null;
  punches: AttendeePunch[];
};

export type AttendanceEmployee = {
  id: number;
  firstName: string;
  middleName: string | null;
  lastName: string;
  biometricNo: string | null;
  photoUrl: string | null;
  branch: string | null;
  position: string | null;
  status: string | null;
  employer: { name: string; company: string | null } | null;
  attendance: AttendanceDay | null;
};

export type AttendanceListRow = AttendanceEmployee & { totalMinutes: number | null; hasPunches: boolean };

export type PrintReportRecord = { attendance: AttendanceDay | null };

export type AttendancePrintRow = {
  date: string;
  timeIn: string;
  breakOut: string;
  breakIn: string;
  timeOut: string;
  otIn: string;
  otOut: string;
  minutes: number | null;
};

export type AttendanceSortColumn = "name" | "biometricNo" | "branch" | "position" | "employer" | "totalMinutes";
export type AttendanceSort = { column: AttendanceSortColumn; direction: "asc" | "desc" };

const RANGE_STORAGE_KEY = "hrdb-attendance-range";

export type SavedRange = { from: string; to: string; active: boolean };

/** Sorts a copy of `rows`; the input array is never mutated. */
export function sortAttendanceRows(rows: AttendanceListRow[], sort: AttendanceSort): AttendanceListRow[] {
  const direction = sort.direction === "asc" ? 1 : -1;
  const compareText = (left: string | null | undefined, right: string | null | undefined) => {
    const a = left?.trim() || "";
    const b = right?.trim() || "";
    if (!a && !b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }) * direction;
  };

  return [...rows].sort((a, b) => {
    let result = 0;
    if (sort.column === "name") {
      result = compareText(
        `${a.firstName} ${a.middleName || ""} ${a.lastName}`,
        `${b.firstName} ${b.middleName || ""} ${b.lastName}`,
      );
    } else if (sort.column === "biometricNo") {
      result = compareText(a.biometricNo, b.biometricNo);
    } else if (sort.column === "branch") {
      result = compareText(a.branch, b.branch);
    } else if (sort.column === "position") {
      result = compareText(a.position, b.position);
    } else if (sort.column === "employer") {
      result = compareText(a.employer?.name, b.employer?.name);
    } else if (a.totalMinutes === null || b.totalMinutes === null) {
      result = a.totalMinutes === b.totalMinutes ? 0 : a.totalMinutes === null ? 1 : -1;
    } else {
      result = (a.totalMinutes - b.totalMinutes) * direction;
    }

    if (result !== 0) return result;
    return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, undefined, { sensitivity: "base" });
  });
}

/** Local (not UTC) yyyy-mm-dd for the given date. */
export function localDateValue(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Local first day of the month containing `date`. */
export function localMonthStart(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

export function isDateText(value: unknown): value is string {
  return typeof value === "string" && value.length === 10 && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

/** "08:05" -> "8:05 AM", "13:45" -> "1:45 PM", empty -> an em dash. */
export function formatTime(value: string | null): string {
  if (!value) return "—";
  const [hourText, minute] = value.split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minute} ${hour < 12 ? "AM" : "PM"}`;
}

/**
 * The date range survives sign-out/restart so returning users see their last report.
 * Returns null when storage is unavailable or the stored value is malformed.
 */
export function readSavedRange(): SavedRange | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(RANGE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedRange>;
    if (!isDateText(parsed.from) || !isDateText(parsed.to) || parsed.from > parsed.to) return null;
    return { from: parsed.from, to: parsed.to, active: Boolean(parsed.active) };
  } catch {
    return null;
  }
}

export function saveSavedRange(from: string, to: string, active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RANGE_STORAGE_KEY, JSON.stringify({ from, to, active }));
  } catch {
    // Storage may be unavailable (private mode); the page still works without it.
  }
}

/* -------------------------------------------------------------------------- */
/* Report math (moved out of the page and print component so it is testable)   */
/* -------------------------------------------------------------------------- */

const DUPLICATE_PUNCH_WINDOW_MINUTES = 10;
const MAX_DAILY_PUNCHES = 6;

function toMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

/** Inclusive list of UTC calendar dates between two yyyy-mm-dd strings. */
export function dateList(from: string, to: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (!Number.isNaN(cursor.getTime()) && cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

/**
 * Collapses a day's raw punches into the report columns (in, break out/in, out,
 * OT in/out) and a break-adjusted duration. Punches within the duplicate window
 * are dropped and at most six kept.
 */
export function buildAttendancePrintRows(records: PrintReportRecord[], from: string, to: string): AttendancePrintRow[] {
  const attendanceByDate = new Map<string, AttendanceDay>();
  for (const record of records) {
    if (record.attendance) attendanceByDate.set(record.attendance.date.slice(0, 10), record.attendance);
  }

  return dateList(from, to).map((date) => {
    const attendance = attendanceByDate.get(date) ?? null;
    const sortedPunches = [...new Set((attendance?.punches ?? []).map((punch) => punch.time.slice(0, 5)))].sort();
    const punches = sortedPunches.reduce<string[]>((kept, punch) => {
      const previousKeptPunch = kept[kept.length - 1];
      if (!previousKeptPunch || toMinutes(punch) - toMinutes(previousKeptPunch) > DUPLICATE_PUNCH_WINDOW_MINUTES) {
        kept.push(punch);
      }
      return kept;
    }, []).slice(0, MAX_DAILY_PUNCHES);

    let timeIn = punches[0] ?? "";
    let timeOut = punches.length > 1 ? punches[punches.length - 1] : "";
    let breakOut = "";
    let breakIn = "";
    let otIn = "";
    let otOut = "";

    if (punches.length === 0 && attendance) {
      timeIn = attendance.timeIn?.slice(0, 5) ?? "";
      timeOut = attendance.timeOut?.slice(0, 5) ?? "";
    } else if (punches.length === 3) {
      // Keep three punches in their chronological slots; don't infer Time Out.
      breakOut = punches[1];
      breakIn = punches[2];
      timeOut = "";
    } else if (punches.length === 5) {
      // A fifth valid punch starts overtime; a sixth valid punch completes it.
      breakOut = punches[1];
      breakIn = punches[2];
      timeOut = punches[3];
      otIn = punches[4];
    } else if (punches.length >= 6) {
      // Overtime day: in, break out, break in, Time Out, OT In, OT Out (strict chronological order).
      breakOut = punches[1];
      breakIn = punches[2];
      timeOut = punches[3];
      otIn = punches[4];
      otOut = punches[5];
    } else if (punches.length >= 2) {
      // 2-4 punches: in, optional breaks, out.
      const middle = punches.slice(1, punches.length - 1);
      breakOut = middle[0] ?? "";
      breakIn = middle[1] ?? "";
    }

    const durationPunches = punches.length > 0
      ? punches
      : timeIn && timeOut ? [timeIn, timeOut] : [];
    let minutes: number | null = null;
    for (let index = 0; index + 1 < durationPunches.length; index += 2) {
      const intervalMinutes = toMinutes(durationPunches[index + 1]) - toMinutes(durationPunches[index]);
      minutes = (minutes ?? 0) + Math.max(0, intervalMinutes);
    }

    return { date, timeIn, breakOut, breakIn, timeOut, otIn, otOut, minutes };
  });
}

/**
 * Break-adjusted minutes for a single attendance day, using the exact same
 * calculation as the printable report so list totals always match the report.
 */
export function attendanceMinutes(attendance: AttendanceDay | null): number | null {
  if (!attendance) return null;
  const row = buildAttendancePrintRows([{ attendance }], attendance.date.slice(0, 10), attendance.date.slice(0, 10))[0];
  return row?.minutes ?? null;
}

/** Daily list rows: one row per employee with their day's total. */
export function buildDailyAttendanceRows(employees: AttendanceEmployee[]): AttendanceListRow[] {
  return employees.map((employee) => ({
    ...employee,
    totalMinutes: attendanceMinutes(employee.attendance),
    hasPunches: Boolean(employee.attendance?.punches.length),
  }));
}

/**
 * Range list rows: merge one row per employee across all days in the range.
 * A day with no punches contributes 0 once any day in the range has minutes;
 * when no day has minutes the total stays null ("no data").
 */
export function buildRangeAttendanceRows(records: AttendanceEmployee[]): AttendanceListRow[] {
  const rowsByEmployee = new Map<number, AttendanceListRow>();
  for (const employee of records) {
    const minutes = attendanceMinutes(employee.attendance);
    const hasPunches = Boolean(employee.attendance?.punches.length);
    const existing = rowsByEmployee.get(employee.id);
    if (existing) {
      existing.totalMinutes = existing.totalMinutes === null && minutes === null
        ? null
        : (existing.totalMinutes ?? 0) + (minutes ?? 0);
      existing.hasPunches ||= hasPunches;
    } else {
      rowsByEmployee.set(employee.id, { ...employee, totalMinutes: minutes, hasPunches });
    }
  }
  return [...rowsByEmployee.values()].sort(
    (a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`),
  );
}

/** Distinct sorted branch names across every row (used for the branch filter). */
export function collectAttendanceBranches(...rowSets: AttendanceListRow[][]): string[] {
  return [...new Set(rowSets.flat().map((employee) => employee.branch).filter((branch): branch is string => Boolean(branch)))].sort();
}

export function filterAttendanceRowsByBranch(rows: AttendanceListRow[], branch: string): AttendanceListRow[] {
  if (!branch) return rows;
  return rows.filter((employee) => employee.branch === branch);
}

export type AttendancePagination<T> = {
  page: number;
  pageCount: number;
  first: number;
  last: number;
  total: number;
  visible: T[];
};

export const ATTENDANCE_PAGE_SIZE = 11;

/** Clamps `page` into range and slices the sorted rows for display. */
export function paginateAttendanceRows<T>(sortedRows: T[], page: number, pageSize: number = ATTENDANCE_PAGE_SIZE): AttendancePagination<T> {
  const total = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * pageSize;
  const visible = sortedRows.slice(start, start + pageSize);
  const first = total === 0 ? 0 : start + 1;
  const last = total === 0 ? 0 : start + visible.length;
  return { page: safePage, pageCount, first, last, total, visible };
}

export type PrintAllItem = { employee: AttendanceListRow; records: AttendanceEmployee[] };

/** One print item per employee: every record in the range, or the single day row. */
export function buildPrintAllItems(
  rangeRecords: AttendanceEmployee[] | null,
  filteredRangeRows: AttendanceListRow[] | null,
  dailyRows: AttendanceListRow[],
): PrintAllItem[] {
  if (rangeRecords) {
    const recordsById = new Map<number, AttendanceEmployee[]>();
    for (const record of rangeRecords) {
      const bucket = recordsById.get(record.id);
      if (bucket) bucket.push(record);
      else recordsById.set(record.id, [record]);
    }
    const seen = new Set<number>();
    const items: PrintAllItem[] = [];
    for (const row of filteredRangeRows ?? []) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      items.push({ employee: row, records: recordsById.get(row.id) ?? [] });
    }
    return items;
  }
  return dailyRows.map((employee) => ({ employee, records: [employee] }));
}
