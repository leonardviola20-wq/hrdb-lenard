"use client";

import { useRef, useState } from "react";
import { ArrowDownTrayIcon, ArrowPathIcon, ArrowUpTrayIcon, PrinterIcon, TrashIcon } from "@heroicons/react/24/outline";
import AttendancePrintReport, { AttendancePrintAllReport } from "@/components/attendance/AttendancePrintReport";
import AttendanceList from "@/components/attendance/AttendanceList";
import { AttendanceDeleteDialog, AttendanceNoticeDialog } from "@/components/attendance/AttendanceDialogs";
import { useAttendanceReport, type AttendanceNotice, type ReportTarget } from "@/components/attendance/hooks/useAttendanceReport";
import { useAttendanceUpload } from "@/components/attendance/hooks/useAttendanceUpload";
import PageHeader from "@/components/ui/PageHeader";

const inputClass = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

export default function AttendancePage() {
  const report = useAttendanceReport();
  const upload = useAttendanceUpload(report.reloadVisibleReports);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [printAllOpen, setPrintAllOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<AttendanceNotice | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notice = upload.notice ?? deleteNotice;
  const setNotice = (next: AttendanceNotice | null) => {
    if (upload.notice) upload.setNotice(next);
    setDeleteNotice(next);
  };
  const message = report.message || upload.message;

  const handleDelete = async () => {
    const next = await report.deleteAllRecords();
    setConfirmDeleteOpen(false);
    if (next) setDeleteNotice(next);
  };

  const reportFrom = report.reportFrom;
  const reportTo = report.reportTo;

  return (
    <main className="flex min-h-[calc(100dvh-8rem)] w-full min-w-0 flex-col overflow-x-hidden bg-slate-50 p-4 sm:p-6">
      <div className="flex w-full min-w-0 flex-1 flex-col space-y-4">
        <PageHeader title="Attendance" subtitle="Attendance tracking and records." />

        <div id="reports" className="flex w-full scroll-mt-24 flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".dat,.txt,.xls,.xlsx,application/vnd.ms-excel"
              onChange={(event) => void upload.handleFileInput(event)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={upload.uploading}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#172554] px-3.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-900 disabled:opacity-50"
            >
              <ArrowUpTrayIcon className="h-4 w-4" /> {upload.uploading ? "Uploading..." : "Upload"}
            </button>
            {report.totalImported !== null && report.totalImported > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => void report.backupRecords()}
                  aria-label="Backup attendance records"
                  title="Backup"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-sky-300 bg-white text-sky-700 transition hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  aria-label="Delete attendance records"
                  title="Delete"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-300 bg-white text-rose-600 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </>
            )}
            {report.totalImported !== null && (
              <span className="inline-flex h-10 items-center whitespace-nowrap rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-600">
                {report.totalImported.toLocaleString()} records
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="whitespace-nowrap text-base font-bold text-slate-500">Date Range:</span>
            <label className="flex items-center gap-1.5 whitespace-nowrap text-sm text-slate-600">
              From:
              <input
                type="date"
                value={reportFrom}
                max={reportTo}
                onChange={(event) => report.setReportFrom(event.target.value)}
                className={`${inputClass} h-10`}
              />
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap text-sm text-slate-600">
              To:
              <input
                type="date"
                value={reportTo}
                min={reportFrom}
                onChange={(event) => report.setReportTo(event.target.value)}
                className={`${inputClass} h-10`}
              />
            </label>
            <button
              type="button"
              onClick={() => void report.generateRangeReport()}
              disabled={report.rangeLoading}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#172554] px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-900 disabled:opacity-50"
            >
              {report.rangeLoading ? "Loading..." : "Go"}
            </button>
            <button
              type="button"
              onClick={() => void report.refreshReport()}
              disabled={report.refreshing || report.rangeLoading}
              aria-label="Refresh report"
              title="Refresh report"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowPathIcon className={`h-4 w-4 ${report.refreshing ? "animate-spin" : ""}`} />
            </button>
            <select
              aria-label="Filter by branch"
              value={report.branchFilter}
              onChange={(event) => report.applyBranchFilter(event.target.value)}
              className="h-10 min-w-[200px] rounded-lg border border-gray-300 bg-white px-3 text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All branches</option>
              {report.branches.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setPrintAllOpen(true)}
              disabled={report.printAllItems.length === 0}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PrinterIcon className="h-4 w-4" /> Print
            </button>
          </div>
        </div>

        {notice && <AttendanceNoticeDialog notice={notice} onClose={() => setNotice(null)} />}
        {confirmDeleteOpen && (
          <AttendanceDeleteDialog
            totalImported={report.totalImported}
            deleting={report.deleting}
            onCancel={() => setConfirmDeleteOpen(false)}
            onConfirm={() => void handleDelete()}
          />
        )}
        {message && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{message}</p>}

        {report.rangeRecords ? (
          <section className="flex flex-1 flex-col space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-8 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-2"><span className="font-semibold text-slate-700">Branch:</span><span>{report.branchFilter || "All branches"}</span></span>
                <span className="inline-flex items-center gap-2"><span className="font-semibold text-slate-700">Total Records:</span><span>{report.rangePagination.total} employees</span></span>
                <span className="inline-flex items-center gap-2"><span className="font-semibold text-slate-700">Period Covered:</span><span>{report.rangeLabel}</span></span>
              </div>
            </div>
            <AttendanceList
              pagination={report.rangePagination}
              sort={report.attendanceSort}
              onToggleSort={report.toggleSort}
              onPageChange={report.setRangePage}
              onViewEmployee={(employee) => setReportTarget({ employee, scope: "range", autoPrint: false })}
              keyPrefix="range"
              emptyMessage="No attendance records match this date range and filter."
            />
          </section>
        ) : (
          <section className="flex flex-1 flex-col space-y-3">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-2"><span className="font-semibold text-slate-700">Branch:</span><span>{report.branchFilter || "All branches"}</span></span>
              <span className="inline-flex items-center gap-2"><span className="font-semibold text-slate-700">Total Records:</span><span>{report.filteredEmployees.length} employees</span></span>
            </div>
            {report.loading ? (
              <p role="status" className="mt-5 rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-700">Loading report...</p>
            ) : (
              <AttendanceList
                pagination={report.dailyPagination}
                sort={report.attendanceSort}
                onToggleSort={report.toggleSort}
                onPageChange={report.setDailyPage}
                onViewEmployee={(employee) => setReportTarget({ employee, scope: "day", autoPrint: false })}
                keyPrefix="day"
                emptyMessage={report.filteredEmployees.length ? "No employees match these filters." : "No active employees found."}
              />
            )}
          </section>
        )}

        {reportTarget && (
          <AttendancePrintReport
            employee={reportTarget.employee}
            records={reportTarget.scope === "range"
              ? (report.rangeRecords ?? []).filter((record) => record.id === reportTarget.employee.id)
              : [reportTarget.employee]}
            from={reportTarget.scope === "range" ? report.printOffset.from : report.date}
            to={reportTarget.scope === "range" ? report.printOffset.to : report.date}
            autoPrint={reportTarget.autoPrint}
            onClose={() => setReportTarget(null)}
          />
        )}
        {printAllOpen && (
          <AttendancePrintAllReport
            items={report.printAllItems}
            from={report.rangeRecords ? report.printOffset.from : report.date}
            to={report.rangeRecords ? report.printOffset.to : report.date}
            onClose={() => setPrintAllOpen(false)}
          />
        )}
      </div>
    </main>
  );
}
