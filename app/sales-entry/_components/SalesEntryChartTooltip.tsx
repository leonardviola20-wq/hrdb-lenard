export type SalesEntryChartTooltipData = {
  x: number;
  y: number;
  heading: string;
  detail: string;
  accessibleLabel: string;
};

const tooltipHeight = 48;
const plotLeft = 104;
const defaultPlotRight = 740;
const plotTop = 20;
const defaultPlotBottom = 296;

export function SalesEntryChartTooltip({
  point,
  plotBottom = defaultPlotBottom,
  plotRight = defaultPlotRight,
}: {
  point: SalesEntryChartTooltipData;
  plotBottom?: number;
  plotRight?: number;
}) {
  const tooltipWidth = Math.min(
    260,
    Math.max(170, Math.max(point.heading.length, point.detail.length) * 7 + 20),
  );
  const x = Math.min(Math.max(point.x - tooltipWidth / 2, plotLeft), plotRight - tooltipWidth);
  const y = point.y > plotTop + tooltipHeight + 8
    ? point.y - tooltipHeight - 8
    : Math.min(point.y + 8, plotBottom - tooltipHeight);
  const textX = x + tooltipWidth - 10;

  return (
    <g role="tooltip" aria-label={point.accessibleLabel} pointerEvents="none">
      <rect x={x} y={y} width={tooltipWidth} height={tooltipHeight} rx="6" fill="#0f172a" />
      <text x={textX} y={y + 18} fill="#ffffff" fontSize="12" fontFamily="sans-serif" textAnchor="end">
        <tspan x={textX}>{point.heading}</tspan>
        <tspan x={textX} dy="16">{point.detail}</tspan>
      </text>
    </g>
  );
}
