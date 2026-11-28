"use client";

import { ArrowPathIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";

const fieldClass =
  "h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
] as const;

// Keep the current selection selectable even if it falls outside the default
// window (e.g. a year restored from a saved filter or a future year).
function yearOptions(selected: number): number[] {
  const current = new Date().getFullYear();
  const first = Math.min(current - 5, selected);
  const last = Math.max(current + 1, selected);
  const options: number[] = [];
  for (let value = first; value <= last; value += 1) options.push(value);
  return options;
}

type GrabSalesToolbarProps = {
  month: number | null;
  year: number;
  branch: string;
  loading: boolean;
  onMonthChange: (value: number | null) => void;
  onYearChange: (value: number) => void;
  onBranchChange: (value: string) => void;
  onRefresh: () => void;
  onAddClick: () => void;
};

export function GrabSalesToolbar({
  month,
  year,
  branch,
  loading,
  onMonthChange,
  onYearChange,
  onBranchChange,
  onRefresh,
  onAddClick,
}: GrabSalesToolbarProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleRefresh = useCallback(() => {
    void onRefresh();
  }, [onRefresh]);

  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-40">
          <select
            value={branch}
            aria-label="Branch"
            onChange={(event) => onBranchChange(event.target.value)}
            className={fieldClass}
          >
            <option value="">All branches</option>
            <option value="Greenhills">Greenhills</option>
            <option value="Shangri-la">Shangri-la</option>
            <option value="Arya 2">Arya 2</option>
            <option value="Magnolia">Magnolia</option>
            <option value="Yasuo">Yasuo</option>
          </select>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={onAddClick}
            disabled={loading}
            className="inline-flex h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" />
            Add Sales
          </button>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((open) => !open)}
            aria-label={mobileFiltersOpen ? "Hide filters" : "Show filters"}
            aria-expanded={mobileFiltersOpen}
            aria-controls="grab-sales-mobile-filters"
            className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:hidden"
          >
            <MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div
          id="grab-sales-mobile-filters"
          className={`${mobileFiltersOpen ? "flex" : "hidden"} w-full flex-col gap-3 sm:flex sm:min-w-0 sm:flex-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end`}
        >
          <div className="w-full sm:w-40">
            <select
              value={month ?? ""}
              aria-label="Applicable month"
              onChange={(event) =>
                onMonthChange(event.target.value === "" ? null : Number(event.target.value))
              }
              className={fieldClass}
            >
              <option value="">All months</option>
              {MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-28">
            <select
              value={year}
              aria-label="Applicable year"
              onChange={(event) => onYearChange(Number(event.target.value))}
              className={fieldClass}
            >
              {yearOptions(year).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div className="flex w-full justify-end sm:w-auto">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={loading ? "Refreshing..." : "Refresh"}
              title={loading ? "Refreshing..." : "Refresh"}
            >
              <ArrowPathIcon className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
