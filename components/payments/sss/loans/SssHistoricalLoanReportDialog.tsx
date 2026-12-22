"use client";

import { PrinterIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { HistoricalSssLoanReport } from "@/app/actions/loans";
import {
  formatHistoricalSssMoney,
  formatHistoricalSssPeriod,
} from "@/components/payments/sss/loans/sssHistoricalReportFormat";
import { SssLoanReportDetailsSection, SssLoanReportMobileList } from "./SssLoanReportShared";

function Detail({ label, value, bold = false }: { label: string; value: string | null; bold?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-2">
      <dt className="shrink-0 text-xs font-semibold text-slate-700">{label}:</dt>
      <dd className={`min-w-0 break-words text-right text-sm tabular-nums text-slate-900 ${bold ? "font-bold" : "font-medium"}`}>{value?.trim() || "—"}</dd>
    </div>
  );
}

function formatPrintAmount(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function HistoricalSssLoanReportDialog({
  report,
  onClose,
}: {
  report: HistoricalSssLoanReport;
  onClose: () => void;
}) {
  if (report.sourceSystem === "imported") {
    return (
      <div
        id="sss-loan-report-print-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="historical-sss-report-title"
          className="sss-loan-report-print-dialog flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        >
          <header className="loan-report-preview-header page-header-surface sss-loan-report-print-header flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h2 id="historical-sss-report-title" className="text-lg font-bold text-slate-900">
                SSS Loan Report Preview
              </h2>
              <div className="loan-report-preview-employer sss-loan-report-print-employer mt-2 space-y-0.5 text-sm">
                <p className="font-semibold text-slate-900">
                  <span className="sss-loan-report-print-label">Employer Name: </span>{report.employerName}
                </p>
                <p className="text-slate-700">
                  <span className="sss-loan-report-print-label">SS Number: </span>{report.employerSssNumber || "—"}
                </p>
                <p className="text-slate-700">
                  <span className="sss-loan-report-print-label">Address: </span>{report.employerAddress || "—"}
                </p>
              </div>
            </div>
            <div className="loan-report-preview-actions hidden shrink-0 items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <PrinterIcon aria-hidden="true" className="h-4 w-4" />
                Print
              </button>
            </div>
          </header>

          <div className="loan-report-print-content sss-loan-report-print-content min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="loan-report-preview-details sss-loan-report-print-details sss-loan-payment-details mb-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-3 lg:grid-cols-2">
              <SssLoanReportDetailsSection title="Report Details">
                <dl className="grid gap-2 sm:grid-cols-2">
                  <Detail label="Month" value={formatHistoricalSssPeriod(report.applicableMonth, report.applicableYear)} />
                  <Detail label="PRN" value={report.prn} />
                  <Detail label="Amount Due" value={formatHistoricalSssMoney(report.amountDue)} bold />
                  <Detail label="Loan Entries" value={String(report.entries.length)} />
                </dl>
              </SssLoanReportDetailsSection>
              <div className="sss-loan-payment-panel hidden border-t border-slate-200 pt-3 sm:block lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
                <SssLoanReportDetailsSection title="Payment Details">
                  <dl className="grid gap-2 sm:grid-cols-2">
                    <Detail label="Pay Date" value={report.payDate} />
                    <Detail label="Ref#" value={report.transactionReference} />
                    <Detail label="Pay Type" value={report.paymentType} />
                    <Detail label="Branch" value={report.sssBranch} />
                    <Detail label="Amount Paid" value={report.amountPaid ? formatHistoricalSssMoney(report.amountPaid) : null} bold />
                  </dl>
                </SssLoanReportDetailsSection>
              </div>
            </div>

            <div className="loan-report-preview-table sss-loan-report-table sss-imported-loan-report-table hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-800">
                  <tr>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3"><span className="sss-loan-report-screen-label">Loan Type</span><span className="sss-loan-report-print-label">Type</span></th>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.entries.map((entry) => (
                    <tr key={entry.id} className="text-slate-900">
                      <td className="px-4 py-3 font-medium text-slate-900">{entry.employeeName}</td>
                      <td className="px-4 py-3">—</td>
                      <td className="px-4 py-3 font-mono text-xs">{entry.loanAccountNumber || "—"}</td>
                      <td className="px-4 py-3">—</td>
                      <td className="px-4 py-3">—</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        <span className="sss-loan-report-screen-value">{formatHistoricalSssMoney(entry.loanAmountDue)}</span>
                        <span className="sss-loan-report-print-value">{formatPrintAmount(entry.loanAmountDue)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <SssLoanReportMobileList
              ariaLabel="Historical SSS loan entries"
              entries={report.entries.map((entry) => ({
                id: entry.id,
                employeeName: entry.employeeName,
                employeeSssNumber: entry.employeeSssNumber,
                details: [`Account: ${entry.loanAccountNumber || "—"}`],
                amounts: [{ label: "Amount Due", value: formatHistoricalSssMoney(entry.loanAmountDue) }],
              }))}
            />
          </div>

          <footer className="loan-report-preview-footer sss-loan-report-print-footer shrink-0 border-t border-slate-200 px-5 py-3">
            <div className="loan-report-preview-totals flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-slate-900">
              <p>Total Amount Due: <span className="tabular-nums">{formatHistoricalSssMoney(report.amountDue)}</span></p>
            </div>
            <div className="sss-loan-report-print-total">
              <span>Total</span>
              <strong className="tabular-nums">{formatPrintAmount(report.amountDue)}</strong>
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

  return (
    <div
      id="sss-loan-report-print-overlay"
      className="sss-loan-report-print-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="historical-sss-report-title"
        className="sss-loan-report-print-dialog flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="loan-report-preview-header sss-loan-report-print-header flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Historical SSS Loan Report · Read-only</p>
            <h2 id="historical-sss-report-title" className="mt-1 text-lg font-bold text-slate-900">
              SSS Loan Report Preview
            </h2>
            <div className="loan-report-preview-employer sss-loan-report-print-employer mt-2 space-y-0.5 text-sm">
              <p className="font-semibold text-slate-900">{report.employerSssNumber || "—"}</p>
              <p className="font-semibold text-slate-900">{report.employerName}</p>
              <p className="text-slate-700">{report.employerAddress || "Address not set"}</p>
              <p className="text-xs text-slate-700">Original saved report #{report.sourceReportId}</p>
            </div>
          </div>
          <div className="loan-report-preview-actions hidden shrink-0 items-center gap-2 sm:flex">
            <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <PrinterIcon aria-hidden="true" className="h-4 w-4" />
              Print
            </button>
            <button type="button" onClick={onClose} aria-label="Close historical SSS loan report" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <XMarkIcon aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="loan-report-print-content sss-loan-report-print-content min-h-0 flex-1 overflow-y-auto p-5">
          <div className="sss-loan-report-print-details sss-loan-payment-details mb-4 grid gap-3 rounded-lg border border-slate-200 bg-white p-3 lg:grid-cols-2">
            <SssLoanReportDetailsSection title="Report Details">
              <dl className="grid gap-2 sm:grid-cols-2">
                <Detail label="Month" value={formatHistoricalSssPeriod(report.applicableMonth, report.applicableYear)} />
                <Detail label="PRN" value={report.prn} />
                <Detail label="Amount Due" value={formatHistoricalSssMoney(report.amountDue)} bold />
                <Detail label="Loan Entries" value={String(report.entries.length)} />
              </dl>
            </SssLoanReportDetailsSection>
            <div className="sss-loan-payment-panel hidden border-t border-slate-200 pt-3 sm:block lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0">
              <SssLoanReportDetailsSection title="Payment Details">
                <dl className="grid gap-2 sm:grid-cols-2">
                  <Detail label="Pay Date" value={report.payDate} />
                  <Detail label="Ref#" value={report.transactionReference} />
                  <Detail label="Pay Type" value={report.paymentType} />
                  <Detail label="Branch" value={report.sssBranch} />
                  <Detail label="Amount Paid" value={report.amountPaid ? formatHistoricalSssMoney(report.amountPaid) : null} bold />
                </dl>
              </SssLoanReportDetailsSection>
            </div>
          </div>

          <div className="sss-loan-report-table sss-historical-loan-report-table hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-700">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">SS Number</th>
                  <th className="px-4 py-3">Loan Account Number</th>
                  <th className="px-4 py-3 text-right">Loan Amount Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{entry.employeeName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{entry.employeeSssNumber || "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{entry.loanAccountNumber || "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatHistoricalSssMoney(entry.loanAmountDue)}</td>
                  </tr>
                ))}
                {report.entries.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-600">This report has no saved loan entries.</td></tr>
                )}
              </tbody>
              <tfoot className="border-t border-slate-200 bg-slate-50">
                <tr>
                  <th colSpan={3} className="px-4 py-3 text-left font-semibold text-slate-800">Saved report amount due</th>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">{formatHistoricalSssMoney(report.amountDue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <SssLoanReportMobileList
            ariaLabel="Historical SSS loan entries"
            entries={report.entries.map((entry) => ({
              id: entry.id,
              employeeName: entry.employeeName,
              employeeSssNumber: entry.employeeSssNumber,
              details: [`Account: ${entry.loanAccountNumber || "—"}`],
              amounts: [{ label: "Amount Due", value: formatHistoricalSssMoney(entry.loanAmountDue) }],
            }))}
          />
        </div>

        <footer className="loan-report-preview-footer sss-loan-report-print-footer shrink-0 border-t border-slate-200 bg-white px-5 py-3">
          <div className="loan-report-preview-totals flex justify-end text-sm font-semibold text-slate-900">
            <p>Total Amount Due: <span className="tabular-nums">{formatHistoricalSssMoney(report.amountDue)}</span></p>
          </div>
          <div className="sss-loan-report-print-total">
            <span>Total</span>
            <strong className="tabular-nums">{formatPrintAmount(report.amountDue)}</strong>
          </div>
          <div className="loan-report-preview-actions mt-3 flex justify-end print:hidden">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Close</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
