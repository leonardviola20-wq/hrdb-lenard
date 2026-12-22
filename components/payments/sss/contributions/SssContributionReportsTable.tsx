"use client";

import ScrollableListTable from "@/components/ui/ScrollableListTable";
import type { ContributionReport } from "@/components/payments/contributions/types";
import SssContributionRowActions from "./SssContributionRowActions";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function money(value: string | null | undefined) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString("en-PH", { style: "currency", currency: "PHP" }) : "—";
}

function date(value: string | null | undefined) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

function status(report: ContributionReport) {
  const amountPaid = Number(report.amountPaid ?? 0);
  const amountDue = Number(report.amountDue);
  if (amountPaid <= 0) return { label: "Pending", styles: "bg-amber-100 text-amber-800" };
  if (amountPaid < amountDue) return { label: "Partial", styles: "bg-amber-100 text-amber-800" };
  return { label: "Paid", styles: "bg-emerald-100 text-emerald-800" };
}

const cell = "min-w-0 px-2 py-3 sm:px-3";

export default function SssContributionReportsTable({
  reports,
  compactMobile = false,
  canEditPayments,
  onViewReport,
  onPayment,
  onEditReport,
  onDeleteReport,
}: {
  reports: ContributionReport[];
  compactMobile?: boolean;
  canEditPayments: boolean;
  onViewReport: (report: ContributionReport) => void;
  onPayment: (report: ContributionReport) => void;
  onEditReport: (report: ContributionReport) => void;
  onDeleteReport: (report: ContributionReport) => void;
}) {
  const grid = compactMobile
    ? "grid grid-cols-2 sm:grid-cols-6 md:grid-cols-7 xl:grid-cols-8"
    : "grid grid-cols-6 md:grid-cols-7 xl:grid-cols-8";
  const headers = [
    <span key="period">Applicable period</span>,
    <span key="prn" className="hidden md:block">PRN Number</span>,
    <span key="employees">Employees</span>,
    <span key="due">Amount due</span>,
    <span key="status">Status</span>,
    <span key="pay-date">Pay date</span>,
    <span key="trans-ref" className="hidden xl:block">Trans Ref#</span>,
    <span key="actions">Actions</span>,
  ];
  const headerCell = [
    cell,
    `${cell} hidden md:block`,
    `${cell} text-right ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} text-right`,
    `${cell} ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} hidden xl:block`,
    `${cell} text-right font-semibold ${compactMobile ? "hidden sm:block" : ""}`,
  ];
  const rowCell = [
    `${cell} font-medium text-slate-900`,
    `${cell} hidden break-all font-mono text-xs md:block`,
    `${cell} text-right tabular-nums ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} break-words text-right tabular-nums font-semibold`,
    `${cell} ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} ${compactMobile ? "hidden sm:block" : ""}`,
    `${cell} hidden break-all font-mono text-xs xl:block`,
    `${cell} text-right ${compactMobile ? "hidden sm:block" : ""}`,
  ];

  return (
    <ScrollableListTable
      ariaLabel="SSS contribution reports"
      className="max-h-[60dvh] w-full text-left text-xs sm:text-sm"
      contentClassName={compactMobile ? "w-full min-w-0" : "w-full min-w-[34rem] sm:min-w-[44rem] md:min-w-[58rem] xl:min-w-[74rem]"}
      header={
        <div role="row" className={`${grid} bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600 sm:text-xs`}>
          {headers.map((header, index) => <div key={index} role="columnheader" className={`${headerCell[index]} bg-slate-50`}>{header}</div>)}
        </div>
      }
      rowsClassName="max-h-[calc(60dvh-3.5rem)] divide-y divide-slate-100"
    >
      {reports.map((report) => {
        const reportStatus = status(report);
        const period = `${months[report.applicableMonth - 1] ?? "—"} ${report.applicableYear}`;
        const statusBadge = <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold sm:text-xs ${reportStatus.styles}`}>{reportStatus.label}</span>;
        const periodCell = compactMobile ? (
          <>
            <span className="hidden sm:inline">{period}</span>
            <div className="sm:hidden">
              <button
                type="button"
                onClick={() => onViewReport(report)}
                aria-label={`View ${period} contribution report`}
                aria-haspopup="dialog"
                className="rounded text-left font-medium text-blue-800 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {period}
              </button>
              <div>{statusBadge}</div>
            </div>
          </>
        ) : period;
        return (
          <div key={report.id} role="row" className={`${grid} text-slate-700 hover:bg-blue-50/40`}>
            <div role="cell" className={rowCell[0]}>{periodCell}</div>
            <div role="cell" className={rowCell[1]}>{report.prn || "—"}</div>
            <div role="cell" className={rowCell[2]}>{report.entries.length}</div>
            <div role="cell" className={rowCell[3]}>{money(report.amountDue)}</div>
            <div role="cell" className={rowCell[4]}>{statusBadge}</div>
            <div role="cell" className={rowCell[5]}>{date(report.payDate)}</div>
            <div role="cell" className={rowCell[6]}>{report.transactionReference || "—"}</div>
            <div role="cell" className={rowCell[7]}>
              <SssContributionRowActions
                report={report}
                canEditPayments={canEditPayments}
                onView={() => onViewReport(report)}
                onPayment={() => onPayment(report)}
                onEdit={() => onEditReport(report)}
                onDelete={() => onDeleteReport(report)}
              />
            </div>
          </div>
        );
      })}
    </ScrollableListTable>
  );
}
