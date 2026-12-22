"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PrinterIcon } from "@heroicons/react/24/outline";
import { formatDurationClock } from "@/lib/duration";
import {
  buildAttendancePrintRows,
  type AttendancePrintRow,
  type PrintReportRecord,
} from "@/lib/attendanceReport";

export type PrintReportEmployee = {
  firstName: string;
  middleName: string | null;
  lastName: string;
  biometricNo: string | null;
  photoUrl: string | null;
  branch: string | null;
  position: string | null;
  status: string | null;
};

export type { PrintReportRecord };

type ReportRow = AttendancePrintRow;

type Props = {
  employee: PrintReportEmployee;
  records: PrintReportRecord[];
  from: string;
  to: string;
  autoPrint?: boolean;
  onClose: () => void;
};

const columns = ["Time In", "Break Out", "Break In", "Time Out", "OT In", "OT Out"] as const;

export default function AttendancePrintReport({ employee, records, from, to, autoPrint, onClose }: Props) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!autoPrint) return;
    const timer = window.setTimeout(() => window.print(), 100);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  if (typeof document === "undefined") return null;

  const rows = buildAttendancePrintRows(records, from, to);

  return createPortal(
    <div
      id="attendance-print-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Attendance report"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 p-4 sm:p-6 print:static print:overflow-visible print:bg-white print:p-0"
    >
      <div className="attendance-sheet mx-auto w-full max-w-3xl rounded-lg bg-white p-6 shadow-xl sm:p-8 print:m-0 print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <div className="mb-5 flex justify-end gap-2 print:hidden">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Close</button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">
            <PrinterIcon className="h-4 w-4" /> Print
          </button>
        </div>

        <ReportSheet employee={employee} rows={rows} from={from} to={to} />
      </div>
    </div>,
    document.body
  );
}

function ReportSheet({ employee, rows, from, to }: { employee: PrintReportEmployee; rows: ReportRow[]; from: string; to: string }) {
  const totalMinutes = rows.reduce((sum, row) => sum + (row.minutes ?? 0), 0);
  const displayName = `${employee.lastName}, ${employee.firstName}${employee.middleName ? ` ${employee.middleName.charAt(0)}.` : ""}`;
  const idNumber = employee.biometricNo ? employee.biometricNo.padStart(9, "0") : "Not set";

  return (
    <div className="attendance-report-sheet text-slate-900 [-webkit-print-color-adjust:exact] [print-color-adjust:exact]">
      <div className="flex items-center justify-between gap-4 border-b-[3px] border-slate-900 pb-2">
        <h1 className="text-xl font-bold tracking-tight">Attendance Report</h1>
        <span className="text-base font-semibold">{employee.branch || "Not set"}</span>
      </div>
      <div className="mt-2 grid grid-cols-[80px_minmax(0,1fr)] items-stretch gap-x-4 text-sm sm:grid-cols-[96px_minmax(0,1fr)]">
        <div className="flex justify-start">
          {employee.photoUrl
            ? <img src={employee.photoUrl} alt={`${displayName} photo`} className="h-28 w-24 rounded border border-slate-300 object-cover" />
            : <div aria-label={`${displayName} photo unavailable`} className="flex h-28 w-20 items-center justify-center rounded border border-slate-300 bg-slate-100 text-lg font-semibold text-slate-500 sm:w-24">{employee.firstName.charAt(0)}{employee.lastName.charAt(0)}</div>}
        </div>
        <div className="flex min-h-28 min-w-0 flex-col justify-between">
          <div className="mt-2 truncate text-lg font-bold">{displayName}</div>
          <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-2 sm:grid-cols-[max-content_minmax(0,1fr)_max-content_minmax(0,1fr)] sm:gap-x-5">
            <span className="font-semibold">Position:</span>
            <span className="min-w-0 truncate border-b border-slate-500 pb-0.5">{employee.position || "Not set"}</span>
            <span className="whitespace-nowrap font-semibold">ID Number:</span>
            <span className="min-w-0 border-b border-slate-500 pb-0.5 font-mono">{idNumber}</span>
            <span className="font-semibold">Status:</span>
            <span className="min-w-0 truncate border-b border-slate-500 pb-0.5">{employee.status || "Not set"}</span>
            <span className="whitespace-nowrap font-semibold">Cut-Off:</span>
            <span className="min-w-0 whitespace-nowrap border-b border-slate-500 pb-0.5">{from} – {to}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-slate-700 text-[11px] uppercase tracking-wide text-white">
              <th scope="col" className="px-1.5 py-1.5 font-semibold">LogDate</th>
              {columns.map((column) => <th key={column} scope="col" className="px-1.5 py-1.5 font-semibold">{column}</th>)}
              <th scope="col" className="px-1.5 py-1.5 text-right font-semibold">Duration</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.date} className="border-b border-slate-200 odd:bg-slate-50">
                <td className="whitespace-nowrap px-1.5 py-1">{row.date}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.timeIn}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.breakOut}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.breakIn}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.timeOut}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.otIn}</td>
                <td className="whitespace-nowrap px-1.5 py-1">{row.otOut}</td>
                <td className="whitespace-nowrap px-1.5 py-1 text-right font-medium">{row.minutes === null ? "—" : formatDurationClock(row.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex items-end justify-between gap-4 border-b border-slate-600 pb-1">
        <div className="h-8" aria-hidden="true" />
        <p className="text-base font-bold">Total Duration = {Math.floor(totalMinutes / 60)} hours {totalMinutes % 60} minutes</p>
      </div>
    </div>
  );
}

export function AttendancePrintAllReport({ items, from, to, onClose }: {
  items: { employee: PrintReportEmployee; records: PrintReportRecord[] }[];
  from: string;
  to: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      id="attendance-print-all-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Attendance report print preview"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 p-4 sm:p-6 print:static print:overflow-visible print:bg-white print:p-0"
    >
      <div className="mx-auto w-full max-w-3xl space-y-6 pb-6 print:space-y-0 print:pb-0">
        <div className="flex justify-end gap-2 print:hidden">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Close</button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">
            <PrinterIcon className="h-4 w-4" /> Print all
          </button>
        </div>
        {items.map((item, index) => (
          <div key={`${item.employee.lastName}-${item.employee.firstName}-${index}`} className="break-after-page rounded-lg bg-white p-6 shadow-xl last:break-after-auto print:m-0 print:rounded-none print:p-0 print:shadow-none">
            <p className="mb-3 border-b border-dashed border-slate-200 pb-1 text-right text-xs font-semibold text-slate-400 print:hidden">Employee {index + 1} of {items.length}</p>
            <ReportSheet employee={item.employee} rows={buildAttendancePrintRows(item.records, from, to)} from={from} to={to} />
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}

