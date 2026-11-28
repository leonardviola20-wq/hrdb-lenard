/**
 * Date-range helpers shared by the Grab Sales screens.
 *
 * `monthLastDay` had three separate implementations (here, GrabSalesList.tsx and
 * app/grab-sales/page.tsx) and the comparison default lived inside the route, untested.
 * All Grab Sales month/period maths now resolves here so the boundaries cannot drift.
 */
import { GRAB_SALES_BRANCHES } from "./grab-sales";

export type GrabSalesDateRange = { start: string; end: string };

export type GrabSalesComparisonView = {
  branchA: string;
  branchB: string;
  period: GrabSalesDateRange;
};

/** True for a real `YYYY-MM-DD` calendar date. */
export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Last calendar day of a month, as a date-only string (`2026-02` → `2026-02-28`). */
export function monthLastDay(year: number, month: number): string {
  const day = new Date(year, month, 0).getDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** First and last day of a month (`month` is 1-based). */
export function monthRange(year: number, month: number): GrabSalesDateRange {
  return {
    start: `${year}-${String(month).padStart(2, "0")}-01`,
    end: monthLastDay(year, month),
  };
}

/** Whole calendar year, inclusive. */
export function yearRange(year: number): GrabSalesDateRange {
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

/**
 * Comparison defaults follow the entries filters: the selected branch versus the first other
 * known branch, over the selected month (or the whole year when no month is chosen).
 */
export function defaultGrabSalesComparisonView(
  branch: string,
  month: number | null,
  year: number,
  branches: readonly string[] = GRAB_SALES_BRANCHES,
): GrabSalesComparisonView {
  const others = branches.filter((candidate) => candidate !== branch);
  const fallback = others[0] ?? GRAB_SALES_BRANCHES[0];
  const period = month === null ? yearRange(year) : monthRange(year, month);
  return { branchA: branch || fallback, branchB: fallback, period };
}
