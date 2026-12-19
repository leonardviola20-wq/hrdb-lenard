import type { SalesEntryAnalyticsGranularity, SalesEntryAnalyticsSeries } from "@/lib/salesEntryAnalytics";
import { SalesEntryDailyChart, type SalesEntryDailyChartType } from "./SalesEntryAnalyticsChart";

export type SalesEntryChartType = SalesEntryDailyChartType;

export function SalesEntryChartRenderer({
  series,
  metricLabel,
  hasEntries,
  chartType,
  granularity = "day",
}: {
  series: SalesEntryAnalyticsSeries[];
  metricLabel: string;
  hasEntries: boolean;
  chartType: SalesEntryChartType;
  granularity?: SalesEntryAnalyticsGranularity;
}) {
  return (
    <SalesEntryDailyChart
      key={chartType}
      series={series}
      metricLabel={metricLabel}
      hasEntries={hasEntries}
      chartType={chartType}
      granularity={granularity}
    />
  );
}
