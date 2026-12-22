"use client";

import { useState } from "react";
import { PrinterIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { formatHistoricalSssMoney, formatHistoricalSssPeriod } from "@/components/payments/sss/loans/sssHistoricalReportFormat";
import { formatLoanStartDate, loanStartDateClass, formatMoney } from "@/components/payments/sss/reports/shared/format";
import { getSssLoanTypeListLabel, isSssLoanType } from "@/lib/sssLoanTypes";
import { SssLoanReportDetailsSection, SssLoanReportMobileList } from "./SssLoanReportShared";

/** The subset of a loan record the preview needs (satisfied by `SssLoan` and `LoanRow`). */
export type PreviewLoan = {
  id: number | string;
  employeeName: string;
  employeeSssNumber: string | null;
  loanAccountNumber: string;
  loanType: string;
  loanDate: string | null;
  status: string;
  monthlyAmortization: string;
  employerName?: string;
};

function half(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100 / 2) / 100 : 0;
}

function formatPrintAmount(value: string) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "\u2014";
}

/**
 * "SSS Loan Report Preview" for the loan accounts currently listed on SSS Payments \u2192 Loan.
 * Same document, header and print output as the saved/imported report preview, but read from
 * the live loan rows. Rows can be narrowed by status; the due column is the full monthly
 * amortization, with the accounting firm's per-cut-off (half) figure beside it.
 */
export default function SssCurrentLoanReportPreview({
  loans,
  employerName,
  employerSssNumber,
  employerAddress,
  month,
  year,
  onClose,
}: {
  loans: PreviewLoan[];
  employerName: string;
  employerSssNumber?: string | null;
  employerAddress?: string | null;
  month: number;
  year: number;
  onClose: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ACTIVE");
  const visible = loans.filter((loan) => statusFilter === "ALL" || loan.status === statusFilter);
  // Only active, employee-linked loans are due; paid/inactive accounts are listed but not totalled.
  const eligible = loans.filter((loan) => loan.status === "ACTIVE");
  const totalCents = eligible.reduce((total, loan) => {
    const amount = Number(loan.monthlyAmortization);
    return total + (Number.isFinite(amount) ? Math.round(amount * 100) : 0);
  }, 0);

  return (
    <div
      id="sss-loan-report-print-overlay"
      className="sss-loan-report-print-overlay fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="current-sss-loan-report-title"
        className="sss-loan-report-print-dialog flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="loan-report-preview-header page-header-surface sss-loan-report-print-header flex shrink-0 flex-col items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row">
          <div className="min-w-0 w-full sm:flex-1">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Current loan accounts {"\u00B7"} not saved</p>
            <h2 id="current-sss-loan-report-title" className="text-lg font-bold text-slate-900">SSS Loan Report Preview</h2>
            <div className="loan-report-preview-employer sss-loan-report-print-employer mt-2 space-y-0.5 text-sm">
              {employerSssNumber && <p className="font-mono font-bold text-slate-900">{employerSssNumber}</p>}
              <p className="font-semibold text-slate-900">{employerName}</p>
              {employerAddress && <p className="text-slate-700">{employerAddress}</p>}
            </div>
          </div>
          <div className="loan-report-preview-actions flex w-full shrink-0 items-center justify-between gap-2 print:hidden sm:w-auto sm:justify-end">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span>Status</span>
              <select
                aria-label="Loan preview status filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
              >
                <option value="ALL">All</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              <PrinterIcon aria-hidden="true" className="h-4 w-4" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close loan report preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <XMarkIcon aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="loan-report-print-content sss-loan-report-print-content min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="loan-report-preview-details sss-loan-report-print-details sss-current-loan-report-details mb-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <SssLoanReportDetailsSection title="Report Details">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">Month</p>
                  <p className="mt-1 font-semibold text-slate-900">{formatHistoricalSssPeriod(month, year)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">Number of Employees</p>
                  <p className="mt-1 font-semibold tabular-nums text-slate-900">{eligible.length}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">Total Monthly Amortization</p>
                  <p className="mt-1 font-semibold tabular-nums text-slate-900">{formatMoney(totalCents / 100)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">Per Cut-off (15 days)</p>
                  <p className="mt-1 font-semibold tabular-nums text-slate-900">{formatMoney(Math.round(totalCents / 2) / 100)}</p>
                </div>
              </div>
            </SssLoanReportDetailsSection>
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-12 text-center text-sm text-slate-600">
              No {statusFilter === "ALL" ? "" : `${statusFilter.toLocaleLowerCase()} `}loan accounts match this filter.
            </p>
          ) : (
            <>
            <div className="loan-report-preview-table sss-loan-report-table sss-current-loan-report-table hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-800">
                  <tr>
                    <th className="w-12 px-4 py-3 text-center">#</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Loan Type</th>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Start Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Monthly</th>
                    <th className="px-4 py-3 text-right">Per Cut-off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((loan, index) => (
                    <tr key={loan.id} className="text-slate-900">
                      <td className="px-4 py-3 text-center text-slate-700">{index + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-slate-900">{loan.employeeName}</span>
                          <span className="font-mono text-xs text-slate-700">{loan.employeeSssNumber || "\u2014"}</span>
                          {loan.employerName && (
                            <span className="text-xs text-slate-700">Employer: {loan.employerName}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">{isSssLoanType(loan.loanType) ? getSssLoanTypeListLabel(loan.loanType) : loan.loanType}</td>
                      <td className="px-4 py-3 font-mono text-xs">{loan.loanAccountNumber}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${isSssLoanType(loan.loanType) ? loanStartDateClass({ loanDate: loan.loanDate ?? "", loanType: loan.loanType }) : "bg-slate-100 text-slate-700"}`}>
                          {isSssLoanType(loan.loanType) ? formatLoanStartDate({ loanDate: loan.loanDate ?? "", loanType: loan.loanType }) : "\u2014"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${loan.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatMoney(loan.monthlyAmortization)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-700">{formatMoney(half(loan.monthlyAmortization))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SssLoanReportMobileList
              ariaLabel="Current SSS loan entries"
              entries={visible.map((loan) => ({
                id: loan.id,
                employeeName: loan.employeeName,
                employeeSssNumber: loan.employeeSssNumber,
                details: [
                  isSssLoanType(loan.loanType) ? getSssLoanTypeListLabel(loan.loanType) : loan.loanType,
                  `Account: ${loan.loanAccountNumber}`,
                  `Start: ${isSssLoanType(loan.loanType) ? formatLoanStartDate({ loanDate: loan.loanDate ?? "", loanType: loan.loanType }) : "—"}`,
                  `Status: ${loan.status}`,
                  ...(loan.employerName ? [`Employer: ${loan.employerName}`] : []),
                ],
                amounts: [
                  { label: "Monthly", value: formatMoney(loan.monthlyAmortization) },
                  { label: "Per Cut-off", value: formatMoney(half(loan.monthlyAmortization)) },
                ],
              }))}
            />
            </>
          )}
        </div>

        <footer className="loan-report-preview-footer sss-loan-report-print-footer shrink-0 border-t border-slate-200 px-5 py-3">
          <div className="loan-report-preview-totals flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-slate-900">
            <p>Total Amount Due: <span className="tabular-nums">{formatHistoricalSssMoney(String(totalCents / 100))}</span></p>
          </div>
          <div className="sss-loan-report-print-total">
            <span>Total</span>
            <strong className="tabular-nums">{formatPrintAmount(String(totalCents / 100))}</strong>
          </div>
          <div className="loan-report-preview-actions mt-3 flex justify-end print:hidden">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
