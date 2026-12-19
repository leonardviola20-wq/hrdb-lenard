import { useCallback, useId, useState } from "react";
import type { SalesEntryAnalyticsGranularity, SalesEntryAnalyticsSeries } from "@/lib/salesEntryAnalytics";
import { grabSaleBranchCode } from "@/lib/grab-sales";
import { SalesEntryChartTooltip, type SalesEntryChartTooltipData } from "./SalesEntryChartTooltip";
import { SalesEntryChartScroller } from "./SalesEntryChartScroller";

const width = 760;
const minHeight = 340;
const maxHeight = 1000;
const left = 104;
const right = 20;
const top = 20;
const bottom = 44;
export const SALES_ENTRY_CHART_COLORS = [
  { stroke: "#1d4ed8", border: "border-blue-700" },
  { stroke: "#047857", border: "border-emerald-700" },
  { stroke: "#b45309", border: "border-amber-700" },
  { stroke: "#7c3aed", border: "border-violet-700" },
  { stroke: "#be123c", border: "border-rose-700" },
  { stroke: "#0e7490", border: "border-cyan-700" },
];

export type SalesEntryDailyChartType = "line" | "bar" | "stackedBar";

function formatCurrency(value: number) {
  return value.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
}

function formatCompactCurrency(value: number) {
  if (value >= 1_000_000) return `₱${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `₱${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  return `₱${Math.round(value)}`;
}

function formatDate(value: string, granularity: SalesEntryAnalyticsGranularity) {
  if (granularity === "month") {
    const [year, month] = value.split("-").map(Number);
    return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1))
      .toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1))
    .toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "UTC" });
}

function formatTooltipDate(value: string, granularity: SalesEntryAnalyticsGranularity) {
  if (granularity === "month") {
    const [year, month] = value.split("-").map(Number);
    return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1))
      .toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1))
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });
}

function formatBucketAria(date: string, granularity: SalesEntryAnalyticsGranularity) {
  if (granularity === "month") return date.slice(0, 7);
  if (granularity === "week") return `Week of ${date}`;
  return date;
}

function formatTooltipCurrency(value: number) {
  return formatCurrency(value).replace("₱", "₱ ");
}

export function SalesEntryDailyChart({
  series,
  metricLabel,
  hasEntries,
  chartType,
  granularity = "day",
}: {
  series: SalesEntryAnalyticsSeries[];
  metricLabel: string;
  hasEntries: boolean;
  chartType: SalesEntryDailyChartType;
  granularity?: SalesEntryAnalyticsGranularity;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const [activePoint, setActivePoint] = useState<SalesEntryChartTooltipData | null>(null);
  const [availableHeight, setAvailableHeight] = useState(0);
  const handleHeightChange = useCallback((next: number) => {
    setAvailableHeight((current) => (current === next ? current : next));
  }, []);
  // Grow the chart design height to fill the card on tall viewports; never shrink below 340.
  const height = Math.min(maxHeight, Math.max(minHeight, Math.round(availableHeight)));

  const plotHeight = height - top - bottom;
  const plotWidth = width - left - right;
  const points = series[0]?.points ?? [];
  const chartTypeLabel = chartType === "stackedBar" ? "stacked bar" : chartType;
  const largestAmount = chartType === "stackedBar"
    ? points.reduce(
      (largest, _point, index) => Math.max(
        largest,
        series.reduce((total, item) => total + (item.points[index]?.value ?? 0), 0),
      ),
      0,
    )
    : series.reduce(
      (largest, item) => item.points.reduce((current, point) => Math.max(current, point.value), largest),
      0,
    );
  const magnitude = largestAmount > 0 ? 10 ** Math.floor(Math.log10(largestAmount)) : 1;
  const scale = largestAmount > 0 ? Math.ceil(largestAmount / magnitude) * magnitude : 1;
  const plotBottom = top + plotHeight;
  const ticks = [0, scale / 2, scale];
  const xFor = (index: number) => left + (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yFor = (value: number) => plotBottom - (value / scale) * plotHeight;
  const dateIndexes = Array.from(new Set([
    0,
    Math.round((points.length - 1) / 4),
    Math.round((points.length - 1) / 2),
    Math.round(((points.length - 1) * 3) / 4),
    points.length - 1,
  ])).filter((index) => index >= 0);
  const activatePoint = (
    branchName: string,
    point: SalesEntryAnalyticsSeries["points"][number],
    index: number,
    yOverride?: number,
  ) => {
    const formattedValue = formatTooltipCurrency(point.value);
    const formattedDate = formatTooltipDate(point.date, granularity);
    const nextPoint = {
      x: xFor(index),
      y: yOverride ?? yFor(point.value),
      heading: `${branchName} · ${formattedDate}`,
      detail: `${metricLabel}: ${formattedValue}`,
      accessibleLabel: `${branchName}, ${formattedDate}: ${metricLabel} ${formattedValue}`,
    };
    setActivePoint((current) => current?.accessibleLabel === nextPoint.accessibleLabel ? current : nextPoint);
  };

  return (
    <div role="region" aria-label={`Sales analytics ${chartTypeLabel} chart`} className="flex min-h-full flex-1 flex-col">
      {!hasEntries && <p role="status" className="mb-2 shrink-0 text-sm text-slate-700">No sales entries found for this date range and branch selection.</p>}
      <SalesEntryChartScroller onHeightChange={handleHeightChange}>
      <svg
        width={width}
        height={height}
        className="block h-auto max-w-none rounded-lg bg-white"
        style={{ width: width, minWidth: width, height: "auto" }}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${titleId} ${descriptionId}`}
        onMouseLeave={() => setActivePoint(null)}
        onMouseMove={(event) => {
          if (chartType === "line") {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const cursorX = ((event.clientX - bounds.left) / bounds.width) * width;
            const cursorY = ((event.clientY - bounds.top) / bounds.height) * height;
            let closest: {
              branchName: string;
              point: SalesEntryAnalyticsSeries["points"][number];
              index: number;
              distance: number;
            } | null = null;
            for (const item of series) {
              for (const [index, point] of item.points.entries()) {
                const distance = Math.hypot(xFor(index) - cursorX, yFor(point.value) - cursorY);
                if (!closest || distance < closest.distance) {
                  closest = { branchName: item.branch.name, point, index, distance };
                }
              }
            }
            if (closest !== null && closest.distance <= 12) {
              activatePoint(closest.branchName, closest.point, closest.index);
            } else {
              setActivePoint(null);
            }
            return;
          }
          // Bar and stacked bar charts reveal values from their per-segment rect handlers.
          if (!(event.target instanceof SVGElement && event.target.closest("[data-chart-point]"))) {
            setActivePoint(null);
          }
        }}
      >
        <title id={titleId}>{metricLabel} {chartTypeLabel} chart by date and branch</title>
        <desc id={descriptionId}>
          Daily {metricLabel.toLocaleLowerCase()} amounts from {points[0]?.date ?? "the selected start date"} to {points[points.length - 1]?.date ?? "the selected end date"}, compared by branch.
        </desc>
        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y} y2={y} stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray={tick === 0 ? undefined : "5 5"} />
              <text x={left - 10} y={y + 5} textAnchor="end" className="fill-slate-800 text-[14px] font-medium">
                {formatCompactCurrency(tick)}
              </text>
            </g>
          );
        })}
        {series.map((item, seriesIndex) => (
          <g key={item.branch.key}>
            {chartType === "line" ? (
              <>
                <polyline
                  points={item.points.map((point, index) => `${xFor(index)},${yFor(point.value)}`).join(" ")}
                  fill="none"
                  stroke={SALES_ENTRY_CHART_COLORS[seriesIndex % SALES_ENTRY_CHART_COLORS.length]?.stroke}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {item.points.map((point, index) => {
                  const color = SALES_ENTRY_CHART_COLORS[seriesIndex % SALES_ENTRY_CHART_COLORS.length]?.stroke;
                  return (
                    <g key={point.date}>
                      <circle
                        cx={xFor(index)}
                        cy={yFor(point.value)}
                        r="11"
                        fill="transparent"
                        pointerEvents="all"
                        role="img"
                        aria-label={`${item.branch.name}, ${formatBucketAria(point.date, granularity)}: ${metricLabel} ${formatCurrency(point.value)}`}
                        tabIndex={0}
                        onFocus={() => activatePoint(item.branch.name, point, index)}
                        onBlur={() => setActivePoint(null)}
                        onMouseEnter={() => activatePoint(item.branch.name, point, index)}
                        onMouseLeave={() => setActivePoint(null)}
                      />
                      <circle
                        cx={xFor(index)}
                        cy={yFor(point.value)}
                        r="2.5"
                        fill={color}
                        pointerEvents="none"
                      />
                    </g>
                  );
                })}
              </>
            ) : item.points.map((point, index) => {
              const slotWidth = plotWidth / Math.max(points.length, 1);
              const isStacked = chartType === "stackedBar";
              const barWidth = Math.min(18, (slotWidth / (isStacked ? 1 : Math.max(series.length, 1))) * 0.72);
              const groupWidth = barWidth * series.length;
              const x = isStacked
                ? left + index * slotWidth + (slotWidth - barWidth) / 2
                : left + index * slotWidth + (slotWidth - groupWidth) / 2 + seriesIndex * barWidth;
              const baseValue = isStacked
                ? series.slice(0, seriesIndex).reduce((total, previous) => total + (previous.points[index]?.value ?? 0), 0)
                : 0;
              const y = yFor(baseValue + point.value);
              const barBottom = isStacked ? yFor(baseValue) : plotBottom;
              return (
                <g key={point.date}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barBottom - y, 0)}
                    fill={SALES_ENTRY_CHART_COLORS[seriesIndex % SALES_ENTRY_CHART_COLORS.length]?.stroke}
                    data-chart-point="true"
                    role="img"
                    aria-label={`${item.branch.name}, ${formatBucketAria(point.date, granularity)}: ${metricLabel} ${formatCurrency(point.value)}`}
                    tabIndex={0}
                    onFocus={() => activatePoint(item.branch.name, point, index, isStacked ? y : undefined)}
                    onBlur={() => setActivePoint(null)}
                    onMouseEnter={() => activatePoint(item.branch.name, point, index, isStacked ? y : undefined)}
                    onMouseLeave={() => setActivePoint(null)}
                  >
                    <title>{`${item.branch.name}, ${formatBucketAria(point.date, granularity)}: ${formatCurrency(point.value)}`}</title>
                  </rect>
                </g>
              );
            })}
          </g>
        ))}
        {dateIndexes.map((index) => {
          const point = points[index];
          return point ? (
            <text key={point.date} x={xFor(index)} y={height - 14} textAnchor="middle" className="fill-slate-800 text-[14px] font-medium">
              {formatDate(point.date, granularity)}
            </text>
          ) : null;
        })}
        {activePoint && <SalesEntryChartTooltip point={activePoint} plotBottom={plotBottom} plotRight={width - right} />}
      </svg>
      </SalesEntryChartScroller>
      <div role="list" aria-label="Chart legend" className="mt-1 flex shrink-0 flex-wrap gap-x-4 gap-y-1">
        {series.map((item, index) => {
          const color = SALES_ENTRY_CHART_COLORS[index % SALES_ENTRY_CHART_COLORS.length];
          const abbreviation = grabSaleBranchCode(item.branch.name) ?? item.branch.name;
          return (
          <span key={item.branch.key} role="listitem" title={item.branch.name} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-800">
            <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color?.stroke }} />
            {abbreviation}
          </span>
          );
        })}
      </div>
      <div className="sr-only">
        <table>
          <caption>{metricLabel} by {granularity === "month" ? "month" : granularity === "week" ? "week" : "date"} and branch</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              {series.map((item) => <th key={item.branch.key} scope="col">{item.branch.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={point.date}>
                <th scope="row">{formatBucketAria(point.date, granularity)}</th>
                {series.map((item) => <td key={item.branch.key}>{formatCurrency(item.points[index]?.value ?? 0)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
