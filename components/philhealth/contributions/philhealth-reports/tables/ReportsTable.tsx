"use client";

import { EyeIcon, EllipsisVerticalIcon, TrashIcon, BanknotesIcon } from "@heroicons/react/24/outline";
import type { Report } from "@/components/philhealth/contributions/philhealth-reports/shared/types";
import { money, period } from "@/components/philhealth/contributions/philhealth-reports/shared/format";

type ReportsTableProps = {
  displayedReports: Report[];
  filteredReports: Report[];
  canEditPayments: boolean;
  reportMenuOpen: number | null;
  setReportMenuOpen: (open: number | null) => void;
  reportMenuRef: React.RefObject<HTMLDivElement | null> | React.RefObject<HTMLDivElement>;
  onViewReport: (report: Report) => void;
  onOpenPayment: (report: Report) => void;
  onDeleteReport: (report: Report) => void;
};

export function ReportsTable({
  displayedReports,
  filteredReports,
  canEditPayments,
  reportMenuOpen,
  setReportMenuOpen,
  reportMenuRef,
  onViewReport,
  onOpenPayment,
  onDeleteReport,
}: ReportsTableProps) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-auto overscroll-contain [scrollbar-gutter:stable]">
        <table className="benefit-report-table w-full table-fixed text-left text-sm text-slate-900">
          <colgroup>
            <col style={{ width: "15%" }} />
            <col style={{ width: "7%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "11%" }} />
            <col style={{ width: "10%" }} />
          </colgroup>
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="bg-slate-100 px-3 py-2 font-bold">Applicable Period</th>
              <th className="bg-slate-100 px-3 py-2 text-right font-bold">Employees</th>
              <th className="bg-slate-100 px-3 py-2 text-right font-bold">Adjustments</th>
              <th className="bg-slate-100 px-3 py-2 text-right font-bold">Amount Due</th>
              <th className="bg-slate-100 px-3 py-2 font-bold">Transaction</th>
              <th className="bg-slate-100 px-3 py-2 font-bold">ePAR</th>
              <th className="bg-slate-100 px-3 py-2 text-right font-bold">Amount Paid</th>
              <th className="bg-slate-100 px-3 py-2 font-bold">Status</th>
              <th className="bg-slate-100 px-3 py-2 text-right font-bold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedReports.map((report) => (
              <tr key={report.id < 0 ? `month-${-report.id}` : report.id} className="hover:bg-slate-50">
                <td className="px-3 py-1 font-semibold">{period(report)}</td>
                <td className="px-3 py-1 text-right tabular-nums">{report.entries.length}</td>
                <td className="px-3 py-1 text-right tabular-nums">{report.payment ? money(Math.max(0, Number(report.payment.amountPaid) - Number(report.amountDue))) : "â€”"}</td>
                <td className="px-3 py-1 text-right font-bold tabular-nums">{money(report.amountDue)}</td>
                <td className="px-3 py-1 text-xs text-slate-600">{report.id < 0 ? "Not created" : (report.payment ? (report.payment.transactionDate || "â€”") : "Unpaid")}</td>
                <td className="px-3 py-1 text-xs text-slate-600">{report.payment ? (report.payment.eparNumber || report.payment.transactionConfirmationNumber || "â€”") : "â€”"}</td>
                <td className="px-3 py-1 text-right font-semibold tabular-nums">{report.payment ? money(report.payment.amountPaid) : "—"}</td>
                <td className="px-3 py-1">{report.id < 0 ? <span className="text-xs text-slate-600">—</span> : <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${report.payment ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{report.payment ? "Paid" : "Pending"}</span>}</td>
                <td className="px-3 py-1 text-right"><div className="relative inline-block text-left" ref={reportMenuOpen === report.id ? reportMenuRef : null}>
                <button type="button" onClick={() => onViewReport(report)} disabled={report.id < 0} aria-label={`View ${period(report)} report`} title="View report and payment details" className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"><EyeIcon className="h-4 w-4" /></button><button type="button" onClick={() => setReportMenuOpen(reportMenuOpen === report.id ? null : report.id)} disabled={report.id < 0} aria-label="Report actions" title="Report actions" className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"><EllipsisVerticalIcon className="h-4 w-4" /></button>{report.id > 0 && reportMenuOpen === report.id && <div className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"><button type="button" onClick={() => { setReportMenuOpen(null); onViewReport(report); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"><EyeIcon className="h-4 w-4" />View report</button><button type="button" onClick={() => { setReportMenuOpen(null); onOpenPayment(report); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"><BanknotesIcon className="h-4 w-4" />{report.payment ? "View or edit payment" : "Record payment"}</button>{canEditPayments && <button type="button" onClick={() => { setReportMenuOpen(null); onDeleteReport(report); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"><TrashIcon className="h-4 w-4" />Delete report</button>}</div>}</div></td>
              </tr>
            ))}
            {!filteredReports.length && <tr><td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-600">No monthly contribution reports have been created yet.</td></tr>}
          </tbody>
          <tfoot className="border-t-2 border-slate-300 bg-slate-100 font-bold"><tr><td className="px-3 py-2">Totals</td><td className="px-3 py-2 text-right tabular-nums">{displayedReports.filter((report) => report.id > 0).reduce((sum, report) => sum + report.entries.length, 0)}</td><td /><td className="px-3 py-2 text-right tabular-nums">{money(displayedReports.filter((report) => report.id > 0).reduce((sum, report) => sum + Number(report.amountDue), 0))}</td><td /><td /><td className="px-3 py-2 text-right tabular-nums">{money(displayedReports.filter((report) => report.id > 0).reduce((sum, report) => sum + Number(report.payment?.amountPaid ?? 0), 0))}</td><td /><td /></tr></tfoot>
        </table>
      </div>
      <footer className="flex shrink-0 items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-700"><span>Showing all {displayedReports.length} record{displayedReports.length === 1 ? "" : "s"}</span></footer>
    </>
  );
}