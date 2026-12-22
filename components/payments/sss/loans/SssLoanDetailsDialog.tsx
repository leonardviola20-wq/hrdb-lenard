"use client";

import { useEffect } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { LoanRow } from "@/app/actions/loans";
import { loanStatusLabels, peso } from "@/components/payments/loans/shared/format";
import { getLoanReportPerCutoffAmount, formatLoanReportMonthlyAmount } from "@/lib/loanReportMonthly";
import { getSssLoanStartDate, parseSssLoanDateOnly } from "@/lib/sssLoanBalance";
import { getSssLoanTypeLabel, toSssLoanTypeCode } from "@/lib/sssLoanTypes";

type Props = {
  loan: LoanRow;
  onClose: () => void;
  onDelete: (loan: LoanRow) => void;
  onUpdate: (loan: LoanRow) => void;
};

export default function SssLoanDetailsDialog({ loan, onClose, onDelete, onUpdate }: Props) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  const loanTypeCode = toSssLoanTypeCode(loan.loanType);
  const loanDate = parseSssLoanDateOnly(loan.loanDate);
  const startOfPayment = loanDate && loanTypeCode
    ? getSssLoanStartDate(loanDate, loanTypeCode)
    : null;
  const formatDate = (date: Date | null) => date
    ? new Intl.DateTimeFormat("en-PH", {
      month: "long",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(date)
    : "—";
  const perCutoffAmount = getLoanReportPerCutoffAmount(loan.monthlyAmortization);
  const sections = [
    {
      title: "Loan Details",
      details: [
        { label: "Account Source", value: loan.source === "LEGACY_SSS_LOAN" ? "Legacy SSS Loan" : "Loan List" },
        { label: "Loan Type", value: loanTypeCode ? getSssLoanTypeLabel(loanTypeCode) : loan.loanType || "—" },
        { label: "Loan Account Number", value: loan.loanAccountNumber },
        { label: "Loan Date", value: formatDate(loanDate) },
        { label: "Start of Payment", value: formatDate(startOfPayment) },
        { label: "Loan Status", value: loanStatusLabels[loan.status] },
        ...(loan.statusReason ? [{ label: "Reason", value: loan.statusReason }] : []),
      ],
    },
    {
      title: "Loan Amounts",
      details: [
        { label: "Loan Amount", value: loan.totalAmount ? peso(loan.totalAmount) : "—" },
        { label: "Monthly Amortization", value: peso(loan.monthlyAmortization) },
        { label: "Per Cut-Off", value: `₱${formatLoanReportMonthlyAmount(perCutoffAmount)}` },
        { label: "Outstanding Balance", value: loan.outstandingBalance ? peso(loan.outstandingBalance) : "—" },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sss-loan-details-heading"
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="sss-loan-details-heading" className="text-lg font-bold text-slate-900">SSS Loan Details</h2>
            <dl className="mt-2 space-y-0.5">
              <div>
                <dt className="sr-only">SSS Employee Number</dt>
                <dd className="break-words text-xl font-bold text-slate-900 sm:text-2xl">{loan.employeeSssNumber || "—"}</dd>
              </div>
              <div>
                <dt className="sr-only">Name</dt>
                <dd className="break-words text-base font-semibold text-slate-900">{loan.employeeName}</dd>
              </div>
              <div>
                <dt className="sr-only">Employer and loan status</dt>
                <dd className="break-words text-sm text-slate-700">
                  {loan.employerName || "—"} - {loanStatusLabels[loan.status]}
                </dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SSS loan details"
            title="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <XMarkIcon aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
          {sections.map(({ title, details: sectionDetails }) => (
            <section key={title} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <h3 className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-sm font-bold text-slate-900">{title}</h3>
              <dl className="divide-y divide-slate-200 p-3">
                {sectionDetails.map(({ label, value }) => (
                  <div key={label} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-start gap-x-3 py-2 first:pt-0 last:pb-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-700">{label}</dt>
                    <dd className="break-words text-sm font-medium text-slate-900">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <footer className="flex shrink-0 flex-col justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={() => onDelete(loan)}
            className="w-full rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-800 focus:outline-none focus:ring-2 focus:ring-rose-500 sm:w-auto"
          >
            Delete
          </button>
          {loan.source !== "LEGACY_SSS_LOAN" && (
            <button
              type="button"
              onClick={() => onUpdate(loan)}
              className="w-full rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-800 focus:outline-none focus:ring-2 focus:ring-violet-500 sm:w-auto"
            >
              Update
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-auto"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}
