import type { SalesEntryBranch, SalesEntryCalculations, SalesEntryInput } from "./salesEntry";

export const SALES_ENTRY_ANALYTICS_METRICS = [
  { key: "grossSales", label: "Gross" },
  { key: "netSales", label: "Net" },
  { key: "serviceCharge", label: "Service Charge" },
  { key: "grabSales", label: "Grab" },
  { key: "cards", label: "Cards" },
  { key: "cashTender", label: "Cash" },
  { key: "discounts", label: "Discounts" },
  { key: "vatCollected", label: "Tax" },
] as const;

export type SalesEntryAnalyticsMetricKey = typeof SALES_ENTRY_ANALYTICS_METRICS[number]["key"];

type SalesEntryAnalyticsInput = Pick<SalesEntryInput, "date" | "employerId" | "branch">
  & Pick<SalesEntryInput, Extract<SalesEntryAnalyticsMetricKey, keyof SalesEntryInput>>
  & Pick<SalesEntryCalculations, Extract<SalesEntryAnalyticsMetricKey, keyof SalesEntryCalculations>>;

type SalesEntryRecordLike = SalesEntryAnalyticsInput
  & Pick<SalesEntryInput, "pax" | "vatSales" | "vatExempt">
  & Pick<SalesEntryCalculations, "grossReceipts" | "totalCollection" | "discounts" | "netSales" | "averageSalesPerPax">;

export type SalesEntryAnalyticsDateRange = {
  start: Date;
  endExclusive: Date;
};

export type SalesEntryAnalyticsSeriesPoint = {
  /** ISO date (YYYY-MM-DD) of the bucket start (day, week start, or month start). */
  date: string;
  value: number;
  hasEntry: boolean;
};

export type SalesEntryAnalyticsSeries = {
  branch: SalesEntryBranch;
  points: SalesEntryAnalyticsSeriesPoint[];
};

export type SalesEntryAnalyticsGranularity = "day" | "week" | "month";

const SALES_ENTRY_ANALYTICS_PERIOD_LABEL = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** Human-readable label for an inclusive analytics date range, e.g. `Dec 2026` or `Dec 2026 – Jan 2027`. */
export function formatSalesEntryAnalyticsPeriod(from: string, to: string): string {
  const fromDate = parseDateOnly(from);
  const toDate = parseDateOnly(to);
  if (!fromDate || !toDate) return "";
  const fromLabel = SALES_ENTRY_ANALYTICS_PERIOD_LABEL.format(fromDate);
  const toLabel = SALES_ENTRY_ANALYTICS_PERIOD_LABEL.format(toDate);
  return fromLabel === toLabel ? fromLabel : `${fromLabel} – ${toLabel}`;
}

/**
 * Chooses the chart bucket size from the inclusive range length:
 * up to 6 weeks is per day, up to 6 months is per week, longer ranges are per month.
 */
export function getSalesEntryAnalyticsGranularity(from: string, to: string): SalesEntryAnalyticsGranularity {
  const days = daysBetween(from, to);
  if (days <= 42) return "day";
  if (monthsBetween(from, to) <= 6) return "week";
  return "month";
}

/**
 * When the analytics range is the current-month default (1st → today or 1st → last day)
 * and no sales entries exist for the selected branches inside it, returns the previous
 * calendar month only (1st → last day). The caller walks further back one month at a
 * time until it finds a month with sales.
 * Returns `null` when no fallback applies (entries exist, or the range is a custom range).
 */
export function getSalesEntryAnalyticsFallbackRange(
  entries: readonly SalesEntryAnalyticsInput[],
  branches: readonly SalesEntryBranch[],
  selectedBranchKeys: readonly string[],
  from: string,
  to: string,
  today: Date = new Date(),
): { from: string; to: string } | null {
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const defaultToday = `${currentMonth}-${String(today.getDate()).padStart(2, "0")}`;
  const lastDay = new Date(Date.UTC(today.getFullYear(), today.getMonth() + 1, 0)).getUTCDate();
  const defaultMonthEnd = `${currentMonth}-${String(lastDay).padStart(2, "0")}`;
  if (from !== `${currentMonth}-01` || (to !== defaultToday && to !== defaultMonthEnd)) return null;
  const selectedKeys = new Set(selectedBranchKeys);
  const branchByScope = new Map(
    branches
      .filter((branch) => selectedKeys.has(branch.key))
      .map((branch) => [`${branch.employerId}|${branch.name}`, branch]),
  );
  if (!branchByScope.size) return null;
  const hasEntries = entries.some((entry) =>
    entry.date >= from
    && entry.date <= to
    && branchByScope.has(`${entry.employerId}|${entry.branch}`),
  );
  if (hasEntries) return null;
  const start = new Date(Date.UTC(today.getFullYear(), today.getMonth() - 1, 1));
  const end = new Date(Date.UTC(today.getFullYear(), today.getMonth(), 0));
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

/** Full calendar month range immediately before the given inclusive month range. */
export function getPreviousSalesEntryAnalyticsMonthRange(from: string): { from: string; to: string } | null {
  const date = parseDateOnly(from);
  if (!date) return null;
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 0));
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

function bucketKey(date: string, granularity: SalesEntryAnalyticsGranularity): string {
  if (granularity === "month") return date.slice(0, 7);
  if (granularity === "week") {
    const parsed = parseDateOnly(date);
    if (!parsed) return date;
    // ISO week starting Monday.
    const day = parsed.getUTCDay();
    const offset = (day + 6) % 7;
    parsed.setUTCDate(parsed.getUTCDate() - offset);
    return parsed.toISOString().slice(0, 10);
  }
  return date;
}

/** Ordered bucket start dates covering the inclusive range at the given granularity. */
function getBucketStarts(from: string, to: string, granularity: SalesEntryAnalyticsGranularity): string[] {
  const dates = getDateRange(from, to);
  if (!dates.length) return [];
  if (granularity === "day") return dates;
  if (granularity === "week") {
    const keys = new Set(dates.map((date) => bucketKey(date, "week")));
    return [...keys].sort();
  }
  const keys = new Set(dates.map((date) => bucketKey(date, "month")));
  return [...keys].sort().map((key) => `${key}-01`);
}

function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10) === value ? date : null;
}

export function parseSalesEntryAnalyticsDateRange(
  from: string | null,
  to: string | null,
): { ok: true; range: SalesEntryAnalyticsDateRange | null } | { ok: false; error: string } {
  if (from === null && to === null) return { ok: true, range: null };
  if (from === null || to === null) {
    return { ok: false, error: "Select a valid analytics date range" };
  }

  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  if (!start || !end) {
    return { ok: false, error: "Enter valid analytics start and end dates" };
  }
  if (start > end) {
    return { ok: false, error: "End date must be on or after start date" };
  }

  return {
    ok: true,
    range: {
      start,
      endExclusive: new Date(end.getTime() + 24 * 60 * 60 * 1000),
    },
  };
}

function getDateRange(from: string, to: string) {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  if (!start || !end || start > end) return [];

  const dates: string[] = [];
  for (let time = start.getTime(); time <= end.getTime(); time += 24 * 60 * 60 * 1000) {
    dates.push(new Date(time).toISOString().slice(0, 10));
  }
  return dates;
}

export function buildSalesEntryAnalyticsSeries(
  entries: readonly SalesEntryAnalyticsInput[],
  branches: readonly SalesEntryBranch[],
  selectedBranchKeys: readonly string[],
  from: string,
  to: string,
  metric: SalesEntryAnalyticsMetricKey,
  granularity: SalesEntryAnalyticsGranularity = "day",
): SalesEntryAnalyticsSeries[] {
  const buckets = getBucketStarts(from, to, granularity);
  if (!buckets.length || !selectedBranchKeys.length) return [];

  const selectedKeys = new Set(selectedBranchKeys);
  const branchByScope = new Map(
    branches
      .filter((branch) => selectedKeys.has(branch.key))
      .map((branch) => [`${branch.employerId}|${branch.name}`, branch]),
  );
  const amountsByBranch = new Map<string, Map<string, number>>();
  const entryDatesByBranch = new Map<string, Set<string>>();
  for (const branch of branchByScope.values()) amountsByBranch.set(branch.key, new Map());
  for (const branch of branchByScope.values()) entryDatesByBranch.set(branch.key, new Set());

  for (const entry of entries) {
    const branch = branchByScope.get(`${entry.employerId}|${entry.branch}`);
    if (!branch || entry.date < from || entry.date > to) continue;
    const amounts = amountsByBranch.get(branch.key);
    if (!amounts) continue;
    const key = bucketKey(entry.date, granularity);
    const cents = Math.round(entry[metric] * 100);
    amounts.set(key, (amounts.get(key) ?? 0) + cents);
    entryDatesByBranch.get(branch.key)?.add(key);
  }

  const keyForBucket = (bucket: string) => granularity === "month" ? bucket.slice(0, 7) : bucket;
  return branches
    .filter((branch) => selectedKeys.has(branch.key))
    .map((branch) => ({
      branch,
      points: buckets.map((date) => {
        const key = keyForBucket(date);
        return {
          date,
          value: (amountsByBranch.get(branch.key)?.get(key) ?? 0) / 100,
          hasEntry: entryDatesByBranch.get(branch.key)?.has(key) ?? false,
        };
      }),
    }));
}

export type SalesEntryAnalyticsSummary = {
  entryCount: number;
  grossSales: number;
  netSales: number;
  grossReceipts: number;
  totalCollection: number;
  discounts: number;
  pax: number;
  averageSalesPerPax: number;
  serviceCharge: number;
  cards: number;
  cash: number;
  grabSales: number;
  vatSales: number;
  vatCollected: number;
  vatExempt: number;
  averageSalesPerDay: number;
  averageSalesPerWeek: number;
  averageSalesPerMonth: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween(from: string, to: string): number {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  if (!start || !end || start > end) return 0;
  return Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

/** Span of inclusive calendar months covering the range (e.g. Dec 15–Jan 15 = 2). */
function monthsBetween(from: string, to: string): number {
  const start = parseDateOnly(from);
  const end = parseDateOnly(to);
  if (!start || !end || start > end) return 0;
  return (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth()) + 1;
}

/**
 * Totals across the selected branches and inclusive date range for the
 * analytics summary cards. Amounts are summed in cents and returned as pesos.
 */
export function summarizeSalesEntryAnalytics(
  entries: readonly SalesEntryRecordLike[],
  branches: readonly SalesEntryBranch[],
  selectedBranchKeys: readonly string[],
  from: string,
  to: string,
): SalesEntryAnalyticsSummary {
  const empty: SalesEntryAnalyticsSummary = {
    entryCount: 0,
    grossSales: 0,
    netSales: 0,
    grossReceipts: 0,
    totalCollection: 0,
    discounts: 0,
    pax: 0,
    averageSalesPerPax: 0,
    serviceCharge: 0,
    cards: 0,
    cash: 0,
    grabSales: 0,
    vatSales: 0,
    vatCollected: 0,
    vatExempt: 0,
    averageSalesPerDay: 0,
    averageSalesPerWeek: 0,
    averageSalesPerMonth: 0,
  };
  if (!selectedBranchKeys.length || !from || !to || from > to) return empty;

  const selectedKeys = new Set(selectedBranchKeys);
  const branchByScope = new Map(
    branches
      .filter((branch) => selectedKeys.has(branch.key))
      .map((branch) => [`${branch.employerId}|${branch.name}`, branch]),
  );
  let entryCount = 0;
  let grossSales = 0;
  let netSales = 0;
  let grossReceipts = 0;
  let totalCollection = 0;
  let discounts = 0;
  let pax = 0;
  let serviceCharge = 0;
  let cards = 0;
  let cash = 0;
  let grabSales = 0;
  let vatSales = 0;
  let vatCollected = 0;
  let vatExempt = 0;

  for (const entry of entries) {
    if (!branchByScope.has(`${entry.employerId}|${entry.branch}`)) continue;
    if (entry.date < from || entry.date > to) continue;
    entryCount += 1;
    grossSales += Math.round(entry.grossSales * 100);
    netSales += Math.round(entry.netSales * 100);
    grossReceipts += Math.round(entry.grossReceipts * 100);
    totalCollection += Math.round(entry.totalCollection * 100);
    discounts += Math.round(entry.discounts * 100);
    pax += entry.pax;
    serviceCharge += Math.round((entry.serviceCharge ?? 0) * 100);
    cards += Math.round(entry.cards * 100);
    cash += Math.round(entry.cashTender * 100);
    grabSales += Math.round(entry.grabSales * 100);
    vatSales += Math.round((entry.vatSales ?? 0) * 100);
    vatCollected += Math.round(entry.vatCollected * 100);
    vatExempt += Math.round((entry.vatExempt ?? 0) * 100);
  }

  const totalCollectionPesos = totalCollection / 100;
  const days = daysBetween(from, to);
  const weeks = days > 0 ? Math.ceil(days / 7) : 0;
  const months = monthsBetween(from, to);
  return {
    entryCount,
    grossSales: grossSales / 100,
    netSales: netSales / 100,
    grossReceipts: grossReceipts / 100,
    totalCollection: totalCollectionPesos,
    discounts: discounts / 100,
    pax,
    averageSalesPerPax: pax > 0 ? Math.round(totalCollection / pax) / 100 : 0,
    serviceCharge: serviceCharge / 100,
    cards: cards / 100,
    cash: cash / 100,
    grabSales: grabSales / 100,
    vatSales: vatSales / 100,
    vatCollected: vatCollected / 100,
    vatExempt: vatExempt / 100,
    averageSalesPerDay: days > 0 ? totalCollectionPesos / days : 0,
    averageSalesPerWeek: weeks > 0 ? totalCollectionPesos / weeks : 0,
    averageSalesPerMonth: months > 0 ? totalCollectionPesos / months : 0,
  };
}

/**
 * Compact peso amount for the summary cards: exact grouped amount below a
 * thousand, then abbreviated (e.g. `₱ 12.5K`, `₱ 1.2M`) so it fits the tile.
 */
export function formatSalesEntryCompactAmount(value: number): string {
  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const format = (scaled: number, suffix: string) =>
    `${sign}₱ ${scaled.toLocaleString("en-PH", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${suffix}`;
  if (absolute >= 1_000_000_000) return format(absolute / 1_000_000_000, "B");
  if (absolute >= 1_000_000) return format(absolute / 1_000_000, "M");
  if (absolute >= 1_000) return format(absolute / 1_000, "K");
  return `${sign}₱ ${absolute.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Full peso amount for the summary card hover/focus tooltip. */
export function formatSalesEntryFullAmount(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}₱ ${Math.abs(value).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
