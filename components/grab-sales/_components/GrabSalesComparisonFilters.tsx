"use client";

import {
  GRAB_SALES_BRANCHES,
  grabSaleBranchCode,
  type GrabSaleDateRange,
} from "@/lib/grab-sales";
import { monthLastDay } from "@/components/grab-sales/_components/comparisonFormat";

type GrabSalesComparisonFiltersProps = {
  branchA: string;
  branchB: string;
  period: GrabSaleDateRange;
  /** Toolbar year: seeds the "Full year" / month presets. */
  year: number;
  onChange: (next: { branchA: string; branchB: string; period: GrabSaleDateRange }) => void;
};

const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const fieldClass =
  "mt-1 h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const labelClass = "block text-xs font-semibold uppercase tracking-wide text-slate-700";

/** Display label for a branch option, e.g. "Shangri-la (AS)". */
export function branchOptionLabel(branch: string): string {
  if (!branch) return "All branches";
  const code = grabSaleBranchCode(branch);
  return code && code !== branch ? `${branch} (${code})` : branch;
}

/**
 * Branch A / branch B pickers plus the compared period. Picking the branch that
 * is already on the other side swaps the two instead of comparing a branch with
 * itself; blank options mean "All branches".
 */
export function GrabSalesComparisonFilters({
  branchA,
  branchB,
  period,
  year,
  onChange,
}: GrabSalesComparisonFiltersProps) {
  const setSide = (side: "branchA" | "branchB", branch: string) => {
    const current = side === "branchA" ? branchA : branchB;
    const other = side === "branchA" ? branchB : branchA;
    // Picking the branch already on the other side swaps the two, so a branch is
    // never compared with itself.
    const next = branch === other ? current : other;
    onChange(
      side === "branchA"
        ? { branchA: branch, branchB: next, period }
        : { branchA: next, branchB: branch, period },
    );
  };

  const setPeriod = (next: GrabSaleDateRange) => onChange({ branchA, branchB, period: next });

  return (
    <div className="border-b border-slate-200">
      <div className="grid gap-3 bg-slate-50 px-4 py-3 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
        <label className={labelClass}>
          First branch
          <select
            aria-label="First branch"
            value={branchA}
            onChange={(event) => setSide("branchA", event.target.value)}
            className={fieldClass}
          >
            <option value="">All branches</option>
            {GRAB_SALES_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>{branchOptionLabel(branch)}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Second branch
          <select
            aria-label="Second branch"
            value={branchB}
            onChange={(event) => setSide("branchB", event.target.value)}
            className={fieldClass}
          >
            <option value="">All branches</option>
            {GRAB_SALES_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>{branchOptionLabel(branch)}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Start
          <input
            type="date"
            aria-label="Comparison start"
            value={period.start}
            onChange={(event) => setPeriod({ start: event.target.value, end: period.end })}
            className={fieldClass}
          />
        </label>
        <label className={labelClass}>
          End
          <input
            type="date"
            aria-label="Comparison end"
            value={period.end}
            onChange={(event) => setPeriod({ start: period.start, end: event.target.value })}
            className={fieldClass}
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
        <span className={labelClass}>Period preset ({year})</span>
        <button
          type="button"
          onClick={() => setPeriod({ start: `${year}-01-01`, end: `${year}-12-31` })}
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Full year
        </button>
        {MONTH_ABBREVIATIONS.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() =>
              setPeriod({
                start: `${year}-${String(index + 1).padStart(2, "0")}-01`,
                end: monthLastDay(year, index + 1),
              })
            }
            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
