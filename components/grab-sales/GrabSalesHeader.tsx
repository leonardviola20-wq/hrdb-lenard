"use client";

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

type GrabSalesHeaderProps = {
  month: number | null;
  year: number;
  branch: string;
  onMonthChange: (value: number | null) => void;
  onYearChange: (value: number) => void;
  onBranchChange: (value: string) => void;
  onRefresh: () => void;
  refreshing?: boolean;
};

export function GrabSalesHeader({
  month,
  year,
  branch,
  onMonthChange,
  onYearChange,
  onBranchChange,
  onRefresh,
  refreshing,
}: GrabSalesHeaderProps) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Sales filters</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-4 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Applicable Month</label>
          <select
            value={month ?? ""}
            onChange={(event) => onMonthChange(event.target.value === "" ? null : Number(event.target.value))}
            className="w-full rounded border border-gray-400 p-2 text-gray-900 sm:max-w-xs"
          >
            <option value="">All months</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
          <input
            type="number"
            min="2000"
            max="2100"
            value={year}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isInteger(value) && value >= 2000 && value <= 2100) onYearChange(value);
            }}
            className="w-full rounded border border-gray-400 p-2 text-gray-900 sm:max-w-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
          <input
            type="text"
            placeholder="All branches"
            value={branch}
            onChange={(event) => onBranchChange(event.target.value)}
            className="w-full rounded border border-gray-400 p-2 text-gray-900"
          />
        </div>
        <div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>
    </section>
  );
}
