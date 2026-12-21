export const GRAB_SALES_COMMISSION_RATE = 0.15;

export type GrabSaleMoneyInput = {
  orderValue: number;
  merchantPromo: number;
  adjustments: number;
  commissionRate?: number;
};

export type GrabSaleMoney = {
  orderValue: number;
  commission: number;
  merchantPromo: number;
  earnings: number;
  adjustments: number;
  totalEarnings: number;
};

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Net sales after the merchant promo deduction (the commission base). */
export function computeNetSales(orderValue: number, merchantPromo: number): number {
  return roundCents(orderValue - merchantPromo);
}

/** 15% (or custom) commission of the order value. */
export function computeCommission(orderValue: number, commissionRate: number = GRAB_SALES_COMMISSION_RATE): number {
  return roundCents(orderValue * commissionRate);
}

/** Order Value less Commission less Merchant Promo. */
export function computeEarnings(orderValue: number, commission: number, merchantPromo: number): number {
  return roundCents(orderValue - commission - merchantPromo);
}

/** Result (Earnings) plus Adjustments. */
export function computeTotalEarnings(earnings: number, adjustments: number): number {
  return roundCents(earnings + adjustments);
}

/** Computes the full money breakdown for a Grab Sales entry.
 * Total Earnings = (Order Value − Merchant Promo) − 15% commission + Adjustments,
 * i.e. commission is 15% of the net sales after the promo deduction. */
export function computeGrabSaleMoney(input: GrabSaleMoneyInput): GrabSaleMoney {
  const netSales = computeNetSales(input.orderValue, input.merchantPromo);
  const commission = computeCommission(netSales, input.commissionRate);
  const earnings = computeEarnings(netSales, commission, 0);
  const totalEarnings = computeTotalEarnings(earnings, input.adjustments);
  return {
    orderValue: input.orderValue,
    commission,
    merchantPromo: input.merchantPromo,
    earnings,
    adjustments: input.adjustments,
    totalEarnings,
  };
}

export type GrabSaleEntry = {
  id?: number;
  date: string;
  numberOfOrders: number;
  orderValue: number;
  commission: number;
  merchantPromo: number;
  earnings: number;
  adjustments: number;
  totalEarnings: number;
  branch: string | null;
  employerId?: number | null;
};

export type GrabSaleEntryInput = {
  date: string;
  numberOfOrders: number;
  orderValue: number;
  merchantPromo: number;
  adjustments: number;
  branch: string | null;
  employerId?: number | null;
  commissionRate?: number;
};

export type GrabSaleListFilters = {
  month: number | null;
  year: number;
  branch: string;
  employerId?: number | null;
};

/** Normalizes blank branch values to the same duplicate scope as a missing branch. */
export function normalizeGrabSaleBranch(branch: string | null | undefined): string | null {
  return branch?.trim() || null;
}

/** Returns the database lookup scope for a duplicate date/branch check. */
export function getGrabSaleDuplicateWhere(date: Date, branch: string | null, excludeId?: number) {
  return {
    date,
    branch: normalizeGrabSaleBranch(branch),
    ...(excludeId === undefined ? {} : { id: { not: excludeId } }),
  };
}

/** Returns the refresh filter scope for a saved entry (kept for page use). */
export function getGrabSaleRefreshFilters(input: Pick<GrabSaleEntryInput, "date" | "branch" | "employerId">) {
  const [year, month] = input.date.split("-").map(Number);
  return {
    month,
    year,
    branch: input.branch ?? "",
    ...(input.employerId !== undefined ? { employerId: input.employerId } : {}),
  };
}

export function buildGrabSaleEntry(input: GrabSaleEntryInput): GrabSaleEntry {
  const money = computeGrabSaleMoney({
    orderValue: input.orderValue,
    merchantPromo: input.merchantPromo,
    adjustments: input.adjustments,
    commissionRate: input.commissionRate,
  });
  return {
    date: input.date,
    numberOfOrders: input.numberOfOrders,
    branch: input.branch ?? null,
    ...money,
  };
}

export function sumGrabSaleEntries(entries: readonly GrabSaleEntry[]): GrabSaleMoney & { numberOfOrders: number } {
  return entries.reduce(
    (acc, entry) => ({
      numberOfOrders: acc.numberOfOrders + entry.numberOfOrders,
      orderValue: acc.orderValue + entry.orderValue,
      commission: acc.commission + entry.commission,
      merchantPromo: acc.merchantPromo + entry.merchantPromo,
      earnings: acc.earnings + entry.earnings,
      adjustments: acc.adjustments + entry.adjustments,
      totalEarnings: acc.totalEarnings + entry.totalEarnings,
    }),
    {
      numberOfOrders: 0,
      orderValue: 0,
      commission: 0,
      merchantPromo: 0,
      earnings: 0,
      adjustments: 0,
      totalEarnings: 0,
    }
  );
}

export const GRAB_SALES_BRANCHES = ["Greenhills", "Shangri-la", "Arya 1", "Arya 2", "Magnolia", "Yasuo"] as const;

const GRAB_SALES_BRANCH_CODES: Record<string, string> = {
  "Arya 2": "A2",
  "Arya 1": "A1",
  Greenhills: "GH",
  "Shangri-la": "AS",
  Magnolia: "AM",
  Yasuo: "YS",
};

/** Grab Sales branch → Employer branch (`Employer.branches`) used to look up the print address.
 *  Keys are stored lowercase so lookups can be case-insensitive.
 *  Greenhills belongs to Persiphila Inc whose employer branch is named "Arya Greenhills". */
const GRAB_SALES_EMPLOYER_BRANCH_BY_BRANCH: Record<string, string> = {
  "arya 2": "Arya 2",
  "arya 1": "Arya 1",
  magnolia: "Arya Magnolia",
  "shangri-la": "Arya Shangri-la",
  greenhills: "Arya Greenhills",
};

/** Returns the Employers Page branch name to match against `Employer.branches` for the print address.
 *  Matching is case-insensitive: the normalized branch is lowercased before the map lookup. */
export function getGrabSaleEmployerBranch(branch: string | null | undefined): string | null {
  const normalized = normalizeGrabSaleBranch(branch);
  if (!normalized) return null;
  const mapped = GRAB_SALES_EMPLOYER_BRANCH_BY_BRANCH[normalized.toLocaleLowerCase("en-US")];
  return mapped ?? normalized;
}

export type GrabSaleEmployerOption = {
  id: number;
  name: string;
  branches?: string | null;
  longAddress?: string | null;
  shortAddress?: string | null;
};

/**
 * Resolves the print address from the Employers data: finds employers whose `branches`
 * matches the selected Grab Sales branch (mapped to the Employer branch name) and returns
 * the single unique address found, or null when none/multiple match.
 */
export function resolveGrabSalePrintAddress(
  branch: string | null | undefined,
  employers: readonly GrabSaleEmployerOption[],
): string | null {
  const matchingEmployers = getGrabSaleEmployersForBranch(branch, employers);
  const addresses = new Set(
    matchingEmployers
      .map((employer) => employer.longAddress?.trim() || employer.shortAddress?.trim() || "")
      .filter(Boolean),
  );
  return addresses.size === 1 ? [...addresses][0] : null;
}

/** Resolves the matching Employer branch's short address for the Sales Entry header. */
export function resolveGrabSaleBranchShortAddress(
  branch: string | null | undefined,
  employers: readonly GrabSaleEmployerOption[],
): string | null {
  const addresses = new Set(
    getGrabSaleEmployersForBranch(branch, employers)
      .map((employer) => employer.shortAddress?.trim() || "")
      .filter(Boolean),
  );
  return addresses.size === 1 ? [...addresses][0] : null;
}

export function getGrabSaleEmployersForBranch(
  branch: string | null | undefined,
  employers: readonly GrabSaleEmployerOption[],
): readonly GrabSaleEmployerOption[] {
  const employerBranch = getGrabSaleEmployerBranch(branch);
  if (!employerBranch) return [];
  const target = employerBranch.trim().toLocaleLowerCase("en-US");
  return employers.filter((employer) =>
    (employer.branches ?? "")
      .split(/\s*[,;/|]\s*|\n/)
      .map((value) => value.trim().toLocaleLowerCase("en-US"))
      .filter(Boolean)
      .includes(target),
  );
}

/** Abbreviated branch code shown in the Grab Sales list (null for blank/legacy branches). */
export function grabSaleBranchCode(branch: string | null | undefined): string | null {
  const normalized = normalizeGrabSaleBranch(branch);
  return normalized ? GRAB_SALES_BRANCH_CODES[normalized] ?? normalized : null;
}

const moneyFormatter = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats a Grab Sales amount with grouped thousands and two decimals, e.g. 1,234.50. */
export function formatGrabSaleMoney(value: number): string {
  return moneyFormatter.format(value);
}

/** Inclusive date-only range (YYYY-MM-DD strings). */
export type GrabSaleDateRange = {
  start: string;
  end: string;
};

/** One calendar day of a printed report: the date plus the entry present on it, if any. */
export type GrabSaleDailyRow = {
  date: string;
  entry: GrabSaleEntry | null;
};

function parseDateOnly(value: string): { y: number; m: number; d: number } {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

function dateOnlyToString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Expands a date-only range into every calendar day (inclusive). Empty when the range is invalid/reversed. */
export function expandGrabSaleDateRange(start: string, end: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return [];
  const begin = parseDateOnly(start);
  const finish = parseDateOnly(end);
  const beginDate = new Date(begin.y, begin.m - 1, begin.d);
  const finishDate = new Date(finish.y, finish.m - 1, finish.d);
  if (Number.isNaN(beginDate.getTime()) || Number.isNaN(finishDate.getTime())) return [];
  if (beginDate > finishDate) return [];
  const dates: string[] = [];
  for (let date = beginDate; date <= finishDate; date.setDate(date.getDate() + 1)) {
    dates.push(dateOnlyToString(date));
  }
  return dates;
}

/** Builds one row model per calendar day in the range; entries are matched by their date-only value. */
export function buildGrabSalesDailyRows(
  entries: readonly GrabSaleEntry[],
  start: string,
  end: string,
): GrabSaleDailyRow[] {
  const byDate = new Map<string, GrabSaleEntry>();
  for (const entry of entries) {
    const key = entry.date.slice(0, 10);
    if (!byDate.has(key)) byDate.set(key, entry);
  }
  return expandGrabSaleDateRange(start, end).map((date) => ({
    date,
    entry: byDate.get(date) ?? null,
  }));
}

/** One printed report row: a month ("Mmm YYYY" label + YYYY-MM key) with the summed money of all entries in it. */
export type GrabSaleMonthlyRow = {
  year: number;
  month: number;
  label: string;
  entries: GrabSaleEntry[];
};

const GRAB_SALE_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Builds one row per calendar month from the period start through end (inclusive).
 *  Each row carries that month's entries; months without entries render as zero totals. */
export function buildGrabSalesMonthlyRows(
  entries: readonly GrabSaleEntry[],
  start: string,
  end: string,
): GrabSaleMonthlyRow[] {
  const dates = expandGrabSaleDateRange(start, end);
  if (dates.length === 0) return [];
  const months: GrabSaleMonthlyRow[] = [];
  const byKey = new Map<string, GrabSaleMonthlyRow>();
  for (const date of dates) {
    const key = date.slice(0, 7);
    let row = byKey.get(key);
    if (!row) {
      const [y, m] = key.split("-").map(Number);
      row = { year: y, month: m, label: `${GRAB_SALE_MONTH_NAMES[m - 1]} ${y}`, entries: [] };
      byKey.set(key, row);
      months.push(row);
    }
  }
  for (const entry of entries) {
    const row = byKey.get(entry.date.slice(0, 7));
    if (row) row.entries.push(entry);
  }
  return months;
}

/** Buckets daily rows into calendar-month sections so each month prints on its own page. */
export function groupGrabSalesDailyRowsByMonth(rows: readonly GrabSaleDailyRow[]): Array<{
  year: number;
  month: number;
  rows: GrabSaleDailyRow[];
}> {
  const sections: Array<{ year: number; month: number; rows: GrabSaleDailyRow[] }> = [];
  for (const row of rows) {
    const { y, m } = parseDateOnly(row.date);
    const last = sections[sections.length - 1];
    if (last && last.year === y && last.month === m) {
      last.rows.push(row);
    } else {
      sections.push({ year: y, month: m, rows: [row] });
    }
  }
  return sections;
}

/** Scope of a branch comparison: two branches over one inclusive period. */
export type GrabSaleComparisonScope = {
  /** First branch (column A). Blank means "all branches". */
  branchA: string;
  /** Second branch (column B). Blank means "all branches". */
  branchB: string;
  period: GrabSaleDateRange;
};

/** One comparable metric summed for a branch. `unit` drives on-screen formatting only. */
export type GrabSaleComparisonMetric = {
  key: keyof GrabSaleMoney & string | "numberOfOrders";
  label: string;
  unit: "money" | "count";
  a: number;
  b: number;
  /** Difference of the first branch's value minus the second branch's value. */
  diff: number;
  /** Percentage change from B to A, or null when B is zero (undefined growth). */
  changePct: number | null;
};

export type GrabSaleComparisonRow = {
  branchA: string;
  branchB: string;
  period: GrabSaleDateRange;
  totalsA: ReturnType<typeof sumGrabSaleEntries>;
  totalsB: ReturnType<typeof sumGrabSaleEntries>;
  metrics: GrabSaleComparisonMetric[];
};

const GRAB_SALE_COMPARISON_METRICS: ReadonlyArray<{
  key: GrabSaleComparisonMetric["key"];
  label: string;
  unit: GrabSaleComparisonMetric["unit"];
}> = [
  { key: "numberOfOrders", label: "# Orders", unit: "count" },
  { key: "orderValue", label: "Order Value", unit: "money" },
  { key: "commission", label: "Commission 15%", unit: "money" },
  { key: "merchantPromo", label: "Merchant Promo", unit: "money" },
  { key: "adjustments", label: "Adjustments", unit: "money" },
  { key: "earnings", label: "Earnings", unit: "money" },
  { key: "totalEarnings", label: "Total Earnings", unit: "money" },
];

/**
 * Builds a branch-vs-branch comparison. Entries are matched by `branch` (exact,
 * trimmed comparison) and filtered to the inclusive date range, so callers can
 * pass the raw range response and get two independent scopes back. Choosing the
 * same branch on both sides compares it against itself (every difference is 0).
 */
export function buildGrabSalesComparison(
  entries: readonly GrabSaleEntry[],
  scope: GrabSaleComparisonScope,
): GrabSaleComparisonRow {
  const inPeriod = entries.filter((entry) => {
    const key = entry.date.slice(0, 10);
    return scope.period.start <= key && key <= scope.period.end;
  });
  const sideEntries = (branch: string) => {
    const target = normalizeGrabSaleBranch(branch);
    if (!target) return inPeriod;
    return inPeriod.filter((entry) => normalizeGrabSaleBranch(entry.branch) === target);
  };

  const totalsA = sumGrabSaleEntries(sideEntries(scope.branchA));
  const totalsB = sumGrabSaleEntries(sideEntries(scope.branchB));

  const metrics: GrabSaleComparisonMetric[] = GRAB_SALE_COMPARISON_METRICS.map((metric) => {
    const a = totalsA[metric.key];
    const b = totalsB[metric.key];
    return {
      key: metric.key,
      label: metric.label,
      unit: metric.unit,
      a,
      b,
      diff: a - b,
      changePct: b === 0 ? null : ((a - b) / Math.abs(b)) * 100,
    };
  });

  return {
    branchA: normalizeGrabSaleBranch(scope.branchA) ?? "",
    branchB: normalizeGrabSaleBranch(scope.branchB) ?? "",
    period: scope.period,
    totalsA,
    totalsB,
    metrics,
  };
}

/** Human label for a comparison side: the branch name, or "All branches" for a blank side. */
export function grabSaleComparisonLabel(branch: string | null | undefined): string {
  return normalizeGrabSaleBranch(branch) ?? "All branches";
}
