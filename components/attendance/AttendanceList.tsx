"use client";

import { ChevronDownIcon, ChevronUpDownIcon, ChevronUpIcon, EyeIcon } from "@heroicons/react/24/outline";
import { formatDurationClock } from "@/lib/duration";
import type { AttendanceListRow, AttendanceSort, AttendanceSortColumn, AttendancePagination } from "@/lib/attendanceReport";

// Shared column tracks so the list header and its rows can never drift apart.
const GRID_COLS = "sm:grid-cols-3 xl:grid-cols-[repeat(5,minmax(0,1fr))_110px_32px_40px]";
const GRID_ROW = `grid grid-cols-1 items-center gap-x-4 px-3 sm:px-4 ${GRID_COLS}`;

const SORTABLE_COLUMNS: [AttendanceSortColumn, string, string][] = [
  ["name", "Name", ""],
  ["biometricNo", "Biometric Number", "hidden sm:block"],
  ["branch", "Branch", "hidden sm:block"],
  ["position", "Position", "hidden sm:block"],
  ["employer", "Employer", "hidden sm:block"],
  ["totalMinutes", "Total Duration", "hidden whitespace-nowrap text-right sm:block"],
];

function sortIndicator(sort: AttendanceSort, column: AttendanceSortColumn) {
  if (sort.column !== column) return <ChevronUpDownIcon className="h-3.5 w-3.5 opacity-50" />;
  return sort.direction === "asc" ? <ChevronUpIcon className="h-3.5 w-3.5" /> : <ChevronDownIcon className="h-3.5 w-3.5" />;
}

type Props = {
  pagination: AttendancePagination<AttendanceListRow>;
  sort: AttendanceSort;
  onToggleSort: (column: AttendanceSortColumn) => void;
  onPageChange: (page: number) => void;
  onViewEmployee: (employee: AttendanceListRow) => void;
  keyPrefix: "range" | "day";
  emptyMessage: string;
};

export default function AttendanceList({
  pagination,
  sort,
  onToggleSort,
  onPageChange,
  onViewEmployee,
  keyPrefix,
  emptyMessage,
}: Props) {
  const { visible, page, pageCount, first, last, total } = pagination;

  return (
    <div className="flex min-h-[320px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className={`${GRID_ROW} bg-slate-100 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600`}>
        {SORTABLE_COLUMNS.map(([column, label, className]) => (
          <div
            key={column}
            role="columnheader"
            aria-sort={sort.column === column ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
            className={className}
          >
            <button
              type="button"
              onClick={() => onToggleSort(column)}
              className={`inline-flex max-w-full items-center gap-1 rounded-sm text-left hover:text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 ${column === "totalMinutes" ? "ml-auto" : ""}`}
            >
              <span>{label}</span>
              <span aria-hidden="true" className="shrink-0">{sortIndicator(sort, column)}</span>
            </button>
          </div>
        ))}
        <div aria-hidden="true" className="hidden xl:block" />
        <div className="hidden sm:block">
          <span className="sr-only">Actions</span>
        </div>
      </div>

      {visible.length === 0 && (
        <p className="m-4 rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-700">
          {emptyMessage}
        </p>
      )}

      {visible.map((employee, index) => {
        const name = [employee.firstName, employee.middleName, employee.lastName].filter(Boolean).join(" ");
        const values = [
          name || "Not set",
          employee.biometricNo || "Not set",
          employee.branch || "Not set",
          employee.position || "Not set",
          employee.employer?.name || "Not set",
        ];
        const duration = employee.totalMinutes === null ? "—" : formatDurationClock(employee.totalMinutes);
        const rowKey = `${keyPrefix}-${employee.id}-${index}`;
        return (
          <article key={rowKey} className={`${GRID_ROW} gap-y-2 border-b border-slate-100 py-2 last:border-b-0`}>
            {values.map((value, valueIndex) => (
              <div
                key={`${rowKey}-${valueIndex}`}
                className={`${valueIndex === 0 ? "" : "hidden sm:block"} min-w-0 break-words text-sm font-medium text-slate-900`}
              >
                {value}
              </div>
            ))}
            <div className="hidden whitespace-nowrap text-right text-sm font-bold text-slate-900 sm:block">{duration}</div>
            <div aria-hidden="true" className="hidden xl:block" />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onViewEmployee(employee)}
                aria-label={`View attendance report for ${name}`}
                title="View report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-blue-700 transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <EyeIcon className="h-4 w-4" />
              </button>
            </div>
          </article>
        );
      })}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 sm:px-4">
        <span>Showing {first}–{last} of {total}</span>
        {pageCount > 1 && (
          <nav aria-label={`${keyPrefix} attendance pages`} className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2">Page {page} of {pageCount}</span>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => onPageChange(page + 1)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
