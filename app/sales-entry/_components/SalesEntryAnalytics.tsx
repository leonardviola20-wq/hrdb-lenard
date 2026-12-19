import { useState } from "react";
import {
  buildSalesEntryAnalyticsSeries,
  SALES_ENTRY_ANALYTICS_METRICS,
  type SalesEntryAnalyticsMetricKey,
} from "@/lib/salesEntryAnalytics";
import type { SalesEntryBranch } from "@/lib/salesEntry";
import type { SalesEntryRecord } from "../_hooks/useSalesEntryData";
import type { SalesEntryChartType } from "./SalesEntryChartRenderer";
import { SalesEntryChartRenderer } from "./SalesEntryChartRenderer";
import { SalesEntryBranchFilter } from "./SalesEntryBranchFilter";

export const salesEntryChartTypes: Array<{ value: SalesEntryChartType; label: string }> = [
  { value: "line", label: "Line" },
  { value: "bar", label: "Bar" },
  { value: "stackedBar", label: "Stacked Bar" },
];

export function SalesEntryAnalytics({
  branches,
  entries,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  loading,
}: {
  branches: SalesEntryBranch[];
  entries: SalesEntryRecord[];
  dateFrom: string;
  dateTo: string;
  onDateFromChange: (date: string) => void;
  onDateToChange: (date: string) => void;
  loading: boolean;
}) {
  const [metric, setMetric] = useState<SalesEntryAnalyticsMetricKey>("grossSales");
  const [selectedBranchKeys, setSelectedBranchKeys] = useState<string[] | null>(null);
  const activeBranchKeys = selectedBranchKeys ?? branches.map((branch) => branch.key);
  const selectedBranches = branches.filter((branch) => activeBranchKeys.includes(branch.key));
  const metricLabel = SALES_ENTRY_ANALYTICS_METRICS.find((option) => option.key === metric)?.label ?? "Gross Sales";
  const series = buildSalesEntryAnalyticsSeries(
    entries,
    branches,
    activeBranchKeys,
    dateFrom,
    dateTo,
    metric,
  );
  const hasEntries = entries.some((entry) =>
    entry.date >= dateFrom
    && entry.date <= dateTo
    && selectedBranches.some((branch) => branch.employerId === entry.employerId && branch.name === entry.branch),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <section
        aria-labelledby="sales-entry-analytics-title"
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700 focus-visible:outline-offset-[-2px]"
      >
        <div className="sticky top-0 z-10 shrink-0 rounded-t-xl bg-white px-4 pb-3 pt-3">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
            <div className="min-w-0 shrink-0">
              <h2 id="sales-entry-analytics-title" className="text-lg font-bold text-slate-900">Analytics</h2>
              <p className="text-sm text-slate-700">Compare daily sales across branches and date ranges.</p>
            </div>
            <div className="flex flex-wrap items-end gap-2 lg:flex-nowrap lg:justify-end">
              <SalesEntryBranchFilter
                branches={branches}
                selectedBranchKeys={activeBranchKeys}
                onChange={setSelectedBranchKeys}
              />
              <fieldset className="min-w-0">
                <legend className="mb-1 text-sm font-medium text-slate-800">Date Range</legend>
                <div className="grid grid-cols-2 gap-2">
                  <label className="min-w-0">
                    <span className="sr-only">From date</span>
                    <input
                      type="date"
                      aria-label="Analytics start date"
                      value={dateFrom}
                      max={dateTo}
                      onChange={(event) => onDateFromChange(event.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
                    />
                  </label>
                  <label className="min-w-0">
                    <span className="sr-only">To date</span>
                    <input
                      type="date"
                      aria-label="Analytics end date"
                      value={dateTo}
                      min={dateFrom}
                      onChange={(event) => onDateToChange(event.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
                    />
                  </label>
                </div>
              </fieldset>
              <label className="min-w-0">
                <span className="mb-1 block text-sm font-medium text-slate-800">Filter type</span>
                <select
                  aria-label="Filter type"
                  value={metric}
                  onChange={(event) => {
                    const nextMetric = SALES_ENTRY_ANALYTICS_METRICS.find((option) => option.key === event.target.value);
                    if (nextMetric) setMetric(nextMetric.key);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                >
                  {SALES_ENTRY_ANALYTICS_METRICS.map((option) => (
                    <option key={option.key} value={option.key}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3">
          {selectedBranches.length === 0 ? (
            <p role="status" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-5 text-center text-sm text-slate-700">
              Select at least one branch to display the chart.
            </p>
          ) : loading ? (
            <p role="status" className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-5 text-center text-sm text-slate-700">Loading chart data...</p>
          ) : (
            <div className="flex flex-1 flex-col gap-3 lg:min-h-0 lg:flex-row">
              {salesEntryChartTypes.map((option) => (
                <section
                  key={option.value}
                  aria-labelledby={`sales-entry-${option.value}-chart-title`}
                  className="flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm lg:min-h-0 lg:basis-0"
                >
                  <h4 id={`sales-entry-${option.value}-chart-title`} className="mb-1 shrink-0 text-sm font-semibold text-slate-900">
                    {option.label} chart
                  </h4>
                  <div className="flex min-h-[280px] flex-1 flex-col lg:min-h-0">
                    <SalesEntryChartRenderer
                      series={series}
                      metricLabel={metricLabel}
                      hasEntries={hasEntries}
                      chartType={option.value}
                    />
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
