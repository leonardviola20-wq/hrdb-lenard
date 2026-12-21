export type LoanPaymentProvider = "SSS" | "PAGIBIG";

export type LoanPaymentRecord = {
  provider: LoanPaymentProvider;
  employerId: number;
  payDate: string | null;
  amountPaid: string | null;
};

export type LoanPaymentMetric = {
  amountPaid: string;
  reportCount: number;
};

export type LoanPaymentYear = {
  year: number;
  months: Array<{
    month: number;
    providers: Record<LoanPaymentProvider, LoanPaymentMetric>;
  }>;
};

export type LoanPaymentAnalytics = {
  providers: Record<LoanPaymentProvider, LoanPaymentMetric>;
  years: LoanPaymentYear[];
};

type Filters = {
  employerId?: number | null;
};

type MutableMetric = {
  amountPaidCents: number;
  reportCount: number;
};

type MutableProviders = Record<LoanPaymentProvider, MutableMetric>;

function emptyMetric(): MutableMetric {
  return { amountPaidCents: 0, reportCount: 0 };
}

function emptyProviders(): MutableProviders {
  return { SSS: emptyMetric(), PAGIBIG: emptyMetric() };
}

function addAmount(metric: MutableMetric, amountPaidCents: number) {
  const total = metric.amountPaidCents + amountPaidCents;
  if (!Number.isSafeInteger(total)) throw new Error("Loan payment total exceeds the safe integer range.");
  metric.amountPaidCents = total;
}

function toCents(value: string): number {
  const match = value.trim().match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw new Error(`Invalid paid amount: ${value}`);
  const whole = Number(match[2]);
  const fraction = Number((match[3] ?? "").padEnd(2, "0"));
  const amount = whole * 100 + fraction;
  if (!Number.isSafeInteger(amount)) throw new Error("Paid amount exceeds the safe integer range.");
  return match[1] === "-" ? -amount : amount;
}

function addMetric(metric: MutableMetric, amountPaidCents: number) {
  addAmount(metric, amountPaidCents);
  metric.reportCount += 1;
}

function formatCents(amountPaidCents: number): string {
  const sign = amountPaidCents < 0 ? "-" : "";
  const absolute = Math.abs(amountPaidCents);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, "0")}`;
}

function serializeMetric(metric: MutableMetric): LoanPaymentMetric {
  return { amountPaid: formatCents(metric.amountPaidCents), reportCount: metric.reportCount };
}

function serializeProviders(summary: MutableProviders): Record<LoanPaymentProvider, LoanPaymentMetric> {
  return { SSS: serializeMetric(summary.SSS), PAGIBIG: serializeMetric(summary.PAGIBIG) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isMetric(value: unknown): value is LoanPaymentMetric {
  return isRecord(value)
    && typeof value.amountPaid === "string"
    && /^-?\d+\.\d{2}$/.test(value.amountPaid)
    && typeof value.reportCount === "number"
    && Number.isSafeInteger(value.reportCount)
    && value.reportCount >= 0;
}

function isProviderMetrics(value: unknown): value is Record<LoanPaymentProvider, LoanPaymentMetric> {
  return isRecord(value) && isMetric(value.SSS) && isMetric(value.PAGIBIG);
}

export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (year < 1 || month < 1 || month > 12) return false;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

export function calculateLoanPaymentAnalytics(
  records: LoanPaymentRecord[],
  filters: Filters = {},
): LoanPaymentAnalytics {
  const totals = emptyProviders();
  const years = new Map<number, MutableProviders[]>();

  for (const record of records) {
    if (!record.payDate || record.amountPaid === null || !isDateOnly(record.payDate)) continue;
    if (filters.employerId != null && record.employerId !== filters.employerId) continue;

    const year = Number(record.payDate.slice(0, 4));
    if (year < 1000) continue;

    const paidCents = toCents(record.amountPaid);
    addMetric(totals[record.provider], paidCents);
    const month = Number(record.payDate.slice(5, 7));
    const yearTotals = years.get(year) ?? Array.from({ length: 12 }, emptyProviders);
    const monthTotals = yearTotals[month - 1];
    if (!monthTotals) throw new Error(`Invalid payment month: ${record.payDate}`);
    addMetric(monthTotals[record.provider], paidCents);
    years.set(year, yearTotals);
  }

  return {
    providers: serializeProviders(totals),
    years: [...years.entries()]
      .sort(([left], [right]) => left - right)
      .map(([year, monthTotals]) => ({
        year,
        months: monthTotals.map((providerTotals, index) => ({
          month: index + 1,
          providers: serializeProviders(providerTotals),
        })),
      })),
  };
}

export function isLoanPaymentAnalytics(value: unknown): value is LoanPaymentAnalytics {
  if (!isRecord(value) || !isProviderMetrics(value.providers) || !Array.isArray(value.years)) {
    return false;
  }

  return value.years.every((year) =>
    isRecord(year)
    && typeof year.year === "number"
    && Number.isSafeInteger(year.year)
    && year.year > 0
    && Array.isArray(year.months)
    && year.months.length === 12
    && year.months.every((month, index) =>
      isRecord(month)
      && month.month === index + 1
      && isProviderMetrics(month.providers)));
}
