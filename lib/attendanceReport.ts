/**
 * Pure helpers for the attendance report page.
 *
 * Previously declared inside app/attendance/page.tsx. The sorting and date logic had no
 * tests, which is the part most likely to break silently.
 */

export type AttendeePunch = { time: string; deviceNumber: string; branch: string };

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
  attendance: { date: string; timeIn: string | null; timeOut: string | null; punches: AttendeePunch[] } | null;
};

export type AttendanceListRow = AttendanceEmployee & { totalMinutes: number | null; hasPunches: boolean };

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
