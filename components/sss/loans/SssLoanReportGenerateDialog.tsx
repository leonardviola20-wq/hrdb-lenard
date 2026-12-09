"use client";

import { useMemo, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { GenerateLoanReportInput, LoanRow } from "@/app/actions/loans";
import { buildLoanReportRuling } from "@/lib/loanReportRuling";
import { monthNames } from "@/components/sss/reports/shared/format";
import { peso } from "@/components/loans/shared/format";

type Props = {
  loans: LoanRow[];
  employers: { id: number; name: string }[];
  onClose: () => void;
  onGenerate: (
    employerId: number,
    applicableDate: string,
    entries: GenerateLoanReportInput["entries"],
  ) => Promise<void>;
};

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

/**
 * Generate Loan Report: pick an employer and a month, then review the ruling's result
 * (grouped by loan type) before saving. The entry list is produced by
 * `buildLoanReportRuling` \u2014 the user never hand-picks loans.
 */
export default function SssLoanReportGenerateDialog({ loans, employers, onClose, onGenerate }: Props) {
  const currentYear = new Date().getFullYear();
  const [employerId, setEmployerId] = useState("");
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [year, setYear] = useState(String(currentYear));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selectedEmployer = employers.find((employer) => String(employer.id) === employerId) ?? null;
  const ruling = useMemo(
    () => selectedEmployer
      ? buildLoanReportRuling(loans, selectedEmployer.name, Number(month), Number(year))
      : null,
    [loans, month, selectedEmployer, year],
  );
  const yearOptions = Array.from({ length: currentYear - 2023 + 2 }, (_, index) => String(currentYear + 1 - index))
    .filter((value) => Number(value) >= 2023);
  const canGenerate = Boolean(selectedEmployer) && Boolean(ruling && ruling.entries.length > 0) && !busy;

  const submit = async () => {
    setError("");
    if (!selectedEmployer) {
      setError("Select an employer first.");
      return;
    }
    if (!ruling || ruling.entries.length === 0) {
      setError("No loan is due for this employer in the selected month.");
      return;
    }
    setBusy(true);
    try {
      await onGenerate(
        selectedEmployer.id,
        `${year}-${String(month).padStart(2, "0")}-01`,
        ruling.entries.map((entry) => ({
          loanId: entry.loanId,
          monthlyAmortization: entry.monthlyAmortization,
        })),
      );
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "Unable to generate the report.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="generate-loan-report-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="page-header-surface flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="generate-loan-report-title" className="text-lg font-bold text-slate-900">Generate Loan Report</h2>
            <p className="mt-1 text-sm text-slate-700">
              Pick the employer and month. Loans are included by the SSS ruling: Salary and Calamity start two months
              after the loan date, Emergency after seven, then every month after that.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="shrink-0 rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            <XMarkIcon aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-semibold text-slate-800 sm:col-span-1">
              Employer
              <select value={employerId} onChange={(event) => { setEmployerId(event.target.value); setError(""); }} className={`${inputClass} mt-1`}>
                <option value="">Select employer</option>
                {employers.map((employer) => (
                  <option key={employer.id} value={String(employer.id)}>{employer.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Applicable Month
              <select value={month} onChange={(event) => { setMonth(event.target.value); setError(""); }} className={`${inputClass} mt-1`}>
                {monthNames.map((label, index) => (
                  <option key={label} value={String(index + 1)}>{label}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Applicable Year
              <select value={year} onChange={(event) => { setYear(event.target.value); setError(""); }} className={`${inputClass} mt-1`}>
                {yearOptions.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>

          {!selectedEmployer && (
            <p role="status" className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Select an employer to preview the loans due for {monthNames[Number(month) - 1]} {year}.
            </p>
          )}

          {selectedEmployer && ruling && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">
                  {selectedEmployer.name} \u00B7 {monthNames[Number(month) - 1]} {year}
                </p>
                <p className="text-sm text-slate-700">
                  {ruling.entries.length} loan{ruling.entries.length === 1 ? "" : "s"} \u00B7 {ruling.employeeCount} employee{ruling.employeeCount === 1 ? "" : "s"}
                </p>
              </div>

              {ruling.groups.filter((group) => group.entries.length > 0).map((group) => (
                <section key={group.type} aria-label={`${group.label} loans`} className="overflow-hidden rounded-xl border border-slate-200">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                    <h3 className="text-sm font-bold text-slate-900">{group.label} ({group.type})</h3>
                    <p className="text-xs font-semibold text-slate-700">
                      Monthly {peso(group.monthlyTotal)} \u00B7 per cut-off {peso(group.cutoffTotal)}
                    </p>
                  </header>
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <tr>
                        <th className="px-4 py-2">Employee</th>
                        <th className="px-4 py-2">Account No.</th>
                        <th className="px-4 py-2 text-right">Monthly Amortization</th>
                        <th className="px-4 py-2 text-right">Per Cut-off (15 days)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {group.entries.map((entry) => (
                        <tr key={entry.loanId} className="text-slate-900">
                          <td className="px-4 py-2 font-medium">{entry.employeeName}</td>
                          <td className="px-4 py-2 font-mono text-xs text-slate-700">{entry.loanAccountNumber}</td>
                          <td className="px-4 py-2 text-right tabular-nums">{peso(entry.monthlyAmortization)}</td>
                          <td className="px-4 py-2 text-right tabular-nums text-slate-700">{peso(entry.cutoffAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}

              {ruling.entries.length === 0 && (
                <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  No loan is due for this employer in {monthNames[Number(month) - 1]} {year}. Loans appear from their
                  first amortization month (Salary/Calamity: loan month + 2, Emergency: loan month + 7).
                </p>
              )}

              {ruling.excluded.some((entry) => entry.reason !== "OUTSIDE_EMPLOYER") && (
                <details className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                    {ruling.excluded.filter((entry) => entry.reason !== "OUTSIDE_EMPLOYER").length} loan
                    {ruling.excluded.filter((entry) => entry.reason !== "OUTSIDE_EMPLOYER").length === 1 ? "" : "s"} not included
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {ruling.excluded.filter((entry) => entry.reason !== "OUTSIDE_EMPLOYER").map((entry) => (
                      <li key={`${entry.loanId}:${entry.reason}`}>
                        {entry.employeeName} \u00B7 {entry.loanAccountNumber} \u2014 {entry.reason === "NOT_DUE"
                          ? `not due until ${entry.startsOn ?? "its start month"}`
                          : "no linked employee"}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}

          {error && <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
        </div>

        <footer className="shrink-0 border-t border-slate-200 px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-900">
              Total monthly {ruling ? peso(ruling.monthlyTotal) : peso("0")}
              {ruling && <span className="ml-2 font-normal text-slate-700">{"\u00B7"} per cut-off {peso(ruling.cutoffTotal)}</span>}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={!canGenerate}
                className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Generating..." : "Generate Report"}
              </button>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}
