/**
 * Generate Loan Report ruling (confirmed 2026-12-08).
 *
 * A loan starts amortizing a fixed number of months after its loan date, determined by its
 * type, and keeps taking its full monthly amortization every month from then on:
 *
 *   Salary (S) / Calamity (C): loan month + 2
 *   Emergency (R):             loan month + 6
 *
 * This mirrors `getSssLoanFirstAmortizationDate` in `lib/sssLoanBalance.ts` \u2014 the report is
 * built from the same rule the rest of the app uses, never from a UI override.
 *
 * The amount saved per employee-month is the FULL monthly amortization. The accounting firm is
 * still sent a per-cut-off figure (two deductions per month, every 15 days); that is shown as
 * `cutoffAmount` for reference and is not what is stored.
 */
import type { LoanRow } from "@/app/actions/loans";
import { getSssLoanFirstAmortizationDate, parseSssLoanDateOnly } from "@/lib/sssLoanBalance";
import { isSssLoanType } from "@/lib/sssLoanTypes";

export type LoanReportRulingType = "S" | "C" | "R";

export type LoanReportRulingEntry = {
  loanId: string;
  employeeName: string;
  loanType: string;
  loanAccountNumber: string;
  monthlyAmortization: string;
  /** Half of the monthly amortization \u2014 the accounting firm's per-cut-off figure (display only). */
  cutoffAmount: string;
};

export type LoanReportRulingExclusion = {
  loanId: string;
  employeeName: string;
  loanType: string;
  loanAccountNumber: string;
  reason: "NOT_DUE" | "OUTSIDE_EMPLOYER" | "NO_EMPLOYEE";
  /** First amortization month (`YYYY-MM`) for NOT_DUE rows. */
  startsOn?: string;
};

export type LoanReportRulingGroup = {
  type: LoanReportRulingType;
  label: string;
  entries: LoanReportRulingEntry[];
  monthlyTotal: string;
  cutoffTotal: string;
};

export type LoanReportRuling = {
  entries: LoanReportRulingEntry[];
  excluded: LoanReportRulingExclusion[];
  groups: LoanReportRulingGroup[];
  monthlyTotal: string;
  cutoffTotal: string;
  employeeCount: number;
};

const TYPE_LABELS: Record<LoanReportRulingType, string> = {
  S: "Salary",
  C: "Calamity",
  R: "Emergency",
};

function money(cents: number): string {
  const whole = Math.floor(Math.abs(cents) / 100);
  return `${cents < 0 ? "-" : ""}${whole}.${String(Math.abs(cents) % 100).padStart(2, "0")}`;
}

function toCents(value: string): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

/** First month (`YYYY-MM`) a loan can be reported, or null when its date is unusable. */
export function loanReportStartMonth(loan: Pick<LoanRow, "loanDate" | "loanType">): string | null {
  if (!isSssLoanType(loan.loanType)) return null;
  const loanDate = parseSssLoanDateOnly(loan.loanDate);
  if (!loanDate) return null;
  const first = getSssLoanFirstAmortizationDate(loanDate, loan.loanType);
  return `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Builds the report from the ruling for one employer and one month.
 *
 * Inactive loans are included for now (payment history is still being fixed) so the preview
 * shows them; only loans that are not yet due, or that belong to another employer / have no
 * employee, are excluded \u2014 and each exclusion is reported back for the preview.
 */
export function buildLoanReportRuling(
  loans: readonly LoanRow[],
  employerName: string,
  month: number,
  year: number,
): LoanReportRuling {
  const period = `${year}-${String(month).padStart(2, "0")}`;
  const entries: LoanReportRulingEntry[] = [];
  const excluded: LoanReportRulingExclusion[] = [];

  for (const loan of loans) {
    if (loan.provider !== "SSS") continue;
    const base = {
      loanId: loan.id,
      employeeName: loan.employeeNameMiddleInitial || loan.employeeName,
      loanType: loan.loanType,
      loanAccountNumber: loan.loanAccountNumber,
    };
    if (loan.employerName !== employerName) {
      excluded.push({ ...base, reason: "OUTSIDE_EMPLOYER" });
      continue;
    }
    if (loan.employeeId === null) {
      excluded.push({ ...base, reason: "NO_EMPLOYEE" });
      continue;
    }
    const startsOn = loanReportStartMonth(loan);
    if (!startsOn || startsOn > period) {
      excluded.push({ ...base, reason: "NOT_DUE", startsOn: startsOn ?? undefined });
      continue;
    }
    const cents = toCents(loan.monthlyAmortization);
    entries.push({
      ...base,
      monthlyAmortization: money(cents),
      cutoffAmount: money(Math.round(cents / 2)),
    });
  }

  const groups = (["S", "C", "R"] as const).map((type) => {
    const groupEntries = entries.filter((entry) => entry.loanType === type);
    const cents = groupEntries.reduce((sum, entry) => sum + toCents(entry.monthlyAmortization), 0);
    return {
      type,
      label: TYPE_LABELS[type],
      entries: groupEntries,
      monthlyTotal: money(cents),
      cutoffTotal: money(Math.round(cents / 2)),
    };
  });

  const totalCents = entries.reduce((sum, entry) => sum + toCents(entry.monthlyAmortization), 0);
  return {
    entries,
    excluded,
    groups,
    monthlyTotal: money(totalCents),
    cutoffTotal: money(Math.round(totalCents / 2)),
    employeeCount: new Set(entries.map((entry) => entry.employeeName)).size,
  };
}
