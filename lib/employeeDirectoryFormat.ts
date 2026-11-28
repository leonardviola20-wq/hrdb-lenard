/**
 * Pure formatting helpers for the employee directory (201 File).
 *
 * These were previously declared inside app/employees/page.tsx. They have no React or
 * browser dependencies so they can be unit tested in isolation.
 */

/** Groups the digits of `value` into the given sizes, joined with hyphens. */
export function formatDigits(value: string, groups: number[]): string {
  const digits = value.replace(/\D/g, "").slice(0, groups.reduce((sum, size) => sum + size, 0));
  let offset = 0;
  return groups
    .map((size) => {
      const part = digits.slice(offset, offset + size);
      offset += size;
      return part;
    })
    .filter(Boolean)
    .join("-");
}

/** Formats a Philippine mobile number as "0912 345 6789". */
export function formatMobile(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)].filter(Boolean).join(" ");
}

export function displayMobile(value: string | null): string {
  return value ? formatMobile(value) : "Not set";
}

/** "dateStarted" -> "Date Started" */
export function formatLabel(value: string): string {
  return value.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

/**
 * Full years between `dateOfBirth` (date-only, ISO) and `today`.
 * Returns null for a missing or unparseable date; never negative.
 */
export function calculateAge(dateOfBirth: string | null, today: Date = new Date()): number | null {
  if (!dateOfBirth) return null;
  const birthDate = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(birthDate.getTime())) return null;
  let age = today.getFullYear() - birthDate.getFullYear();
  if (today < new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate())) age -= 1;
  return Math.max(0, age);
}

export function displayDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : "Not set";
}

/** Date-only value rendered as e.g. "Jan 05, 2024". */
export function displayJoinedDate(value: string | null): string {
  if (!value) return "Not set";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(date);
}

/** ISO date for CSV export; empty string when unset. */
export function csvDate(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

/** Route for an employee's 201 File. */
export function employeeFileHref(employeeId: number): string {
  return `/employees/${employeeId}`;
}
