"use client";

import { useMemo, useState } from "react";
import type { GenerateLoanReportInput, LoanReportRow, LoanRow } from "@/app/actions/loans";
import { sumLoanReportMonthlyAmounts } from "@/lib/loanReportMonthly";
import { resolveLoanReportEligibility, resolveLoanReportSelection } from "@/lib/loanReportSelection";
import {
  getExistingLoanReportMonths,
  getPreviousLoanEntriesForAvailableLoans,
  getLatestPreviousLoanReportForEmployer,
  sortLoanRowsByEmployee,
} from "@/lib/loanReportGeneration";

type Props = {
  provider: LoanRow["provider"];
  loans: LoanRow[];
  employers: { id: number; name: string }[];
  previousReports: LoanReportRow[];
  initialEmployerId?: string;
  onGenerate: (
    employerId: number,
    applicableDate: string,
    entries: GenerateLoanReportInput["entries"],
  ) => Promise<void>;
};

/**
 * Generate Loan Report state.
 *
 * The report is always entitled to every eligible loan of the selected employer,
 * regardless of the list search. Filtering only narrows what the table shows:
 * - the select-all checkbox always adds/removes every eligible loan, and
 * - each row's Monthly amount is its selected amortization snapshot, defaulting
 *   to the loan's own amortization (never to a value the row cannot post).
 * This is why `eligible`/`selected` are keyed by loan, not by the visible rows.
 */
export function useLoanReportPanel({
  provider,
  loans,
  employers,
  previousReports,
  initialEmployerId,
  onGenerate,
}: Props) {
  const currentYear = new Date().getFullYear();
  const [month, setMonth] = useState(() => String(new Date().getMonth() + 1).padStart(2, "0"));
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [employerId, setEmployerId] = useState(initialEmployerId ?? "");
  const [monthlyAmounts, setMonthlyAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(loans.map((loan) => [loan.id, loan.monthlyAmortization])),
  );
  const [focusedMonthlyLoanId, setFocusedMonthlyLoanId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedEmployer = employers.find((employer) => employer.id === Number(employerId));
  const selectedEmployerName = selectedEmployer?.name ?? "";
  const occupiedMonths = getExistingLoanReportMonths(
    previousReports,
    selectedEmployerName,
    provider,
  );
  const duplicateMonth = occupiedMonths.includes(`${year}-${month}`);
  const latestPreviousReport = getLatestPreviousLoanReportForEmployer(
    previousReports,
    selectedEmployerName,
  );

  // Every loan that can post to this report: the selected employer and a linked employee.
  // The provider is not filtered here because the dashboard's combined view generates one
  // snapshot from every selected employer loan (the API validates per provider).
  const eligible = useMemo(
    () => resolveLoanReportEligibility(loans, selectedEmployerName),
    [loans, selectedEmployerName],
  );
  const eligibleById = useMemo(() => new Map(eligible.map((loan) => [loan.id, loan])), [eligible]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matches = term
      ? eligible.filter((loan) =>
        loan.employeeName.toLowerCase().includes(term) ||
        loan.loanAccountNumber.toLowerCase().includes(term) ||
        loan.loanType.toLowerCase().includes(term),
      )
      : eligible;
    return sortLoanRowsByEmployee(matches);
  }, [eligible, search]);

  const yearOptions = useMemo(() => {
    const loanYears = loans.flatMap((loan) => {
      const loanYear = Number((loan.loanDate ?? "").slice(0, 4));
      return Number.isInteger(loanYear) && loanYear > 0 ? [loanYear] : [];
    });
    const firstYear = Math.min(currentYear - 10, ...loanYears);
    const lastYear = Math.max(currentYear, ...loanYears);
    return Array.from({ length: lastYear - firstYear + 1 }, (_, index) =>
      String(lastYear - index),
    );
  }, [currentYear, loans]);

  // Selected entries always resolve to an eligible loan with its own snapshot amount.
  const selectedLoans = resolveLoanReportSelection(eligible, selected);
  const monthlyFor = (loanId: string) => {
    const loan = eligibleById.get(loanId);
    return monthlyAmounts[loanId] ?? loan?.monthlyAmortization ?? "";
  };
  let totalMonthly: string | null;
  try {
    totalMonthly = sumLoanReportMonthlyAmounts(selectedLoans.map((loan) => monthlyFor(loan.id)));
  } catch {
    totalMonthly = null;
  }

  const loadPreviousReport = () => {
    if (!latestPreviousReport) return;
    try {
      const entries = getPreviousLoanEntriesForAvailableLoans(
        latestPreviousReport.entries,
        new Set(eligible.map((loan) => loan.id)),
      );
      setSelected(new Set(entries.map((entry) => entry.loanId)));
      setMonthlyAmounts({
        ...Object.fromEntries(eligible.map((loan) => [loan.id, loan.monthlyAmortization])),
        ...Object.fromEntries(entries.map((entry) => [entry.loanId, entry.monthlyAmortization])),
      });
      setSearch("");
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the previous report.");
    }
  };

  const submit = async () => {
    setError("");
    if (!employerId) {
      setError("Select an employer before choosing loans.");
      return;
    }
    if (selectedLoans.length === 0) {
      setError("Select at least one loan to include.");
      return;
    }
    if (duplicateMonth) {
      const providerName = provider === "SSS" ? "SSS" : "Pag-IBIG";
      setError(
        `A ${providerName} report for ${selectedEmployerName} already exists for ${month}/${year}. Select another month.`,
      );
      return;
    }
    const entries = selectedLoans.map((loan) => ({
      loanId: loan.id,
      monthlyAmortization: monthlyFor(loan.id),
    }));
    // Non-positive monthly amounts are not reportable, so label the row instead of posting it.
    const blank = selectedLoans.filter((loan) => !normalizePositive(monthlyFor(loan.id)));
    if (blank.length > 0) {
      setError(
        `Enter a monthly amount for ${blank.length} selected loan${blank.length === 1 ? "" : "s"} before generating the report.`,
      );
      return;
    }
    setBusy(true);
    try {
      await onGenerate(Number(employerId), `${year}-${month}-01`, entries);
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "Unable to generate the report.");
    } finally {
      setBusy(false);
    }
  };

  const changeEmployer = (value: string) => {
    setEmployerId(value);
    setSelected(new Set());
    setMonthlyAmounts(Object.fromEntries(loans.map((loan) => [loan.id, loan.monthlyAmortization])));
    setError("");
  };

  const selectAll = () => setSelected(new Set(eligible.map((loan) => loan.id)));
  const clearSelection = () => setSelected(new Set());

  return {
    busy,
    changeEmployer,
    allSelected: eligible.length > 0 && selectedLoans.length === eligible.length,
    canSelect: Boolean(selectedEmployer) && eligible.length > 0,
    duplicateMonth,
    eligibleCount: eligible.length,
    employerId,
    error,
    filtered,
    focusedMonthlyLoanId,
    hasPreviousReport: Boolean(latestPreviousReport),
    occupiedMonths,
    month,
    monthlyAmounts,
    monthlyFor,
    search,
    selected,
    selectedCount: selectedLoans.length,
    selectedEmployerName,
    setFocusedMonthlyLoanId,
    setMonth,
    setMonthlyAmounts,
    setSearch,
    setSelected,
    setYear,
    selectAll,
    clearSelection,
    submit,
    totalMonthly,
    year,
    yearOptions,
    loadPreviousReport,
  };
}

function normalizePositive(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export default useLoanReportPanel;
