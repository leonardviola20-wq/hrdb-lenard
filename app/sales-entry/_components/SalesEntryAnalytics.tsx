import {
  buildSalesEntryAnalyticsSeries,
  formatSalesEntryAnalyticsPeriod,
  getSalesEntryAnalyticsGranularity,
  SALES_ENTRY_ANALYTICS_METRICS,
  summarizeSalesEntryAnalytics,
  type SalesEntryAnalyticsMetricKey,
} from "@/lib/salesEntryAnalytics";
import type { SalesEntryBranch } from "@/lib/salesEntry";
import type { SalesEntryRecord } from "../_hooks/useSalesEntryData";
import type { SalesEntryChartType } from "./SalesEntryChartRenderer";
import { SalesEntryChartRenderer } from "./SalesEntryChartRenderer";
import { SalesEntryAnalyticsSummaryCards } from "./SalesEntryAnalyticsSummaryCards";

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
  forceMonthly = false,
  loading,
  metric,
  activeBranchKeys,
}: {
  branches: SalesEntryBranch[];
  entries: SalesEntryRecord[];
  dateFrom: string;
  dateTo: string;
  forceMonthly?: boolean;
  loading: boolean;
  metric: SalesEntryAnalyticsMetricKey;
  activeBranchKeys: string[];
}) {
  const selectedBranches = branches.filter((branch) => activeBranchKeys.includes(branch.key));
  const metricLabel = SALES_ENTRY_ANALYTICS_METRICS.find((option) => option.key === metric)?.label ?? "Gross Sales";
  const periodLabel = formatSalesEntryAnalyticsPeriod(dateFrom, dateTo);
  const granularity = forceMonthly ? "month" : getSalesEntryAnalyticsGranularity(dateFrom, dateTo);
  const series = buildSalesEntryAnalyticsSeries(
    entries,
    branches,
    activeBranchKeys,
    dateFrom,
    dateTo,
    metric,
    granularity,
  );
  const hasEntries = entries.some((entry) =>
    entry.date >= dateFrom
    && entry.date <= dateTo
    && selectedBranches.some((branch) => branch.employerId === entry.employerId && branch.name === entry.branch),
  );
  const summary = summarizeSalesEntryAnalytics(entries, branches, activeBranchKeys, dateFrom, dateTo);

  return (
    <section
      aria-label="Sales analytics"
      tabIndex={0}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-blue-700 focus-visible:outline-offset-[-2px]"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 pt-3">
        <SalesEntryAnalyticsSummaryCards summary={summary} periodLabel={periodLabel} />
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
                <div className="flex min-h-[300px] flex-1 flex-col lg:min-h-0">
                  <SalesEntryChartRenderer
                    series={series}
                    metricLabel={metricLabel}
                    hasEntries={hasEntries}
                    chartType={option.value}
                    granularity={granularity}
                  />
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
