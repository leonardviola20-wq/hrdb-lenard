import type { LoanPaymentProvider, LoanPaymentYear } from "@/lib/loanPaymentAnalytics";

const width = 480;
const height = 210;
const left = 58;
const right = 8;
const top = 18;
const bottom = 30;
const plotHeight = height - top - bottom;
const plotWidth = width - left - right;
const providerDetails: Record<LoanPaymentProvider, {
  label: string;
  historicalStyles: Array<{
    color: string;
    markerClass: string;
    dash?: string;
    dashClass?: string;
  }>;
  latestStyle: {
    color: string;
    markerClass: string;
    dash: string;
    dashClass: string;
  };
}> = {
  SSS: {
    label: "SSS",
    historicalStyles: [
      { color: "#2563eb", markerClass: "border-blue-600" },
      { color: "#3b82f6", markerClass: "border-blue-500", dash: "2 3", dashClass: "border-dotted" },
      { color: "#1e40af", markerClass: "border-blue-800", dash: "8 3 2 3", dashClass: "border-dashed" },
    ],
    latestStyle: { color: "#1d4ed8", markerClass: "border-blue-700", dash: "5 4", dashClass: "border-dashed" },
  },
  PAGIBIG: {
    label: "Pag-IBIG",
    historicalStyles: [
      { color: "#059669", markerClass: "border-emerald-600" },
      { color: "#0f766e", markerClass: "border-teal-700", dash: "2 3", dashClass: "border-dotted" },
      { color: "#065f46", markerClass: "border-emerald-900", dash: "8 3 2 3", dashClass: "border-dashed" },
    ],
    latestStyle: { color: "#047857", markerClass: "border-emerald-700", dash: "5 4", dashClass: "border-dashed" },
  },
};
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatYear(year: number): string {
  return String(year).padStart(4, "0");
}

function formatCurrency(value: number): string {
  return value.toLocaleString("en-PH", { style: "currency", currency: "PHP" });
}

function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) return `₱${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (value >= 1_000) return `₱${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}K`;
  return `₱${Math.round(value)}`;
}

export default function LoanPaymentGroupedChart({
  years,
  provider,
}: {
  years: LoanPaymentYear[];
  provider: LoanPaymentProvider;
}) {
  const details = providerDetails[provider];
  const validYears = years.filter((year, index, allYears) =>
    year.year >= 1000
    && allYears.findIndex((candidate) => candidate.year === year.year) === index);
  const series = validYears.map((year, index) => {
    const isLatestYear = index === validYears.length - 1;
    const style = isLatestYear
      ? details.latestStyle
      : details.historicalStyles[index % details.historicalStyles.length];
    return { year, yearLabel: formatYear(year.year), ...style };
  });
  const largestAmount = Math.max(0, ...validYears.flatMap((year) =>
    year.months.map((month) => Number(month.providers[provider].amountPaid))));
  const magnitude = largestAmount > 0 ? 10 ** Math.floor(Math.log10(largestAmount)) : 1;
  const scale = largestAmount > 0 ? Math.ceil(largestAmount / magnitude) * magnitude : 1;
  const plotBottom = top + plotHeight;
  const ticks = [0, scale / 2, scale];
  const yFor = (value: number) => plotBottom - (value / scale) * plotHeight;
  const xFor = (index: number) => left + (index / (monthNames.length - 1)) * plotWidth;

  return (
    <div role="region" aria-label={`${details.label} yearly loan payment comparison`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-slate-800">Monthly paid</h4>
        <div className="flex flex-wrap gap-x-3 gap-y-1" aria-label={`${details.label} chart legend`}>
          {series.map((item) => (
            <span key={item.year.year} className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-700">
              <span
                aria-hidden="true"
                className={`h-0 w-3 border-t-2 ${item.markerClass} ${item.dashClass ?? ""}`}
              />
              {item.yearLabel}
            </span>
          ))}
        </div>
      </div>
      <svg
        className="h-auto w-full"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${provider.toLowerCase()}-loan-chart-title ${provider.toLowerCase()}-loan-chart-description`}
      >
        <title id={`${provider.toLowerCase()}-loan-chart-title`}>
          {details.label} monthly loan payments by year
        </title>
        <desc id={`${provider.toLowerCase()}-loan-chart-description`}>
          Lines compare {details.label} paid loan amounts for each year by payment month. Line colors and patterns distinguish each year.
        </desc>
        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray={tick === 0 ? undefined : "4 4"} />
              <text x={left - 6} y={y + 3} textAnchor="end" className="fill-slate-700 text-[9px]">
                {formatCompactCurrency(tick)}
              </text>
            </g>
          );
        })}
        {series.map((item) => {
          const points = item.year.months
            .map((month, index) => `${xFor(index)},${yFor(Number(month.providers[provider].amountPaid))}`)
            .join(" ");
          return (
            <g key={item.year.year}>
              <polyline
                points={points}
                fill="none"
                stroke={item.color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={item.dash}
              />
              {item.year.months.map((month, index) => {
                const metric = month.providers[provider];
                const amount = Number(metric.amountPaid);
                return (
                  <circle key={month.month} cx={xFor(index)} cy={yFor(amount)} r="2.5" fill={item.color} tabIndex={0}>
                    <title>{`${details.label}, ${monthNames[month.month - 1]} ${item.yearLabel}: ${formatCurrency(amount)}, ${metric.reportCount} paid reports`}</title>
                  </circle>
                );
              })}
            </g>
          );
        })}
        {monthNames.map((month, index) => (
          <text key={month} x={xFor(index)} y={height - 10} textAnchor="middle" className="fill-slate-700 text-[9px]">
            {month}
          </text>
        ))}
      </svg>
      <div className="sr-only">
        <table>
          <caption>{details.label} monthly loan payments by year</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              {series.map((item) => <th key={item.year.year} scope="col">{item.yearLabel}</th>)}
            </tr>
          </thead>
          <tbody>
            {monthNames.map((month, index) => (
              <tr key={month}>
                <th scope="row">{month}</th>
                {series.map((item) => {
                  const metric = item.year.months[index].providers[provider];
                  return (
                    <td key={item.year.year}>
                      {formatCurrency(Number(metric.amountPaid))}, {metric.reportCount} paid reports
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
