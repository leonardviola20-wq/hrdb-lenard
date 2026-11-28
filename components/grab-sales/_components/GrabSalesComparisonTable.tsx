"use client";

import {
  formatGrabSaleMoney,
  type GrabSaleComparisonMetric,
  type GrabSaleComparisonRow,
} from "@/lib/grab-sales";
import {
  changeLabel,
  signedCount,
  signedMoney,
} from "@/components/grab-sales/_components/comparisonFormat";

type GrabSalesComparisonTableProps = {
  comparison: GrabSaleComparisonRow;
  labelA: string;
  labelB: string;
};

const headClass = "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700";

/** One metric row: both values, the difference, % change and a relative share bar pair. */
function ComparisonRow({
  metric,
  labelA,
  labelB,
}: {
  metric: GrabSaleComparisonMetric;
  labelA: string;
  labelB: string;
}) {
  const format = metric.unit === "money" ? formatGrabSaleMoney : (value: number) => String(value);
  const max = Math.max(metric.a, metric.b, 1);
  const change = changeLabel(metric.changePct);
  const emphasized = metric.key === "totalEarnings";
  return (
    <tr>
      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-900">
        {metric.label}
      </th>
      <td
        aria-label={`${labelA} ${metric.label}`}
        className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${emphasized ? "font-semibold text-slate-900" : "text-slate-700"}`}
      >
        {format(metric.a)}
      </td>
      <td
        aria-label={`${labelB} ${metric.label}`}
        className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${emphasized ? "font-semibold text-slate-900" : "text-slate-700"}`}
      >
        {format(metric.b)}
      </td>
      <td
        className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${metric.diff > 0 ? "text-emerald-700" : metric.diff < 0 ? "text-rose-700" : "text-slate-700"}`}
      >
        {metric.unit === "money" ? signedMoney(metric.diff) : signedCount(metric.diff)}
      </td>
      <td className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${change.tone}`}>{change.text}</td>
      <td className="px-4 py-3">
        <div className="flex flex-col gap-1" aria-hidden="true">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-700" style={{ width: `${(metric.a / max) * 100}%` }} />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-amber-600" style={{ width: `${(metric.b / max) * 100}%` }} />
          </div>
        </div>
      </td>
    </tr>
  );
}

export function GrabSalesComparisonTable({ comparison, labelA, labelB }: GrabSalesComparisonTableProps) {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full min-w-[760px] border-collapse text-sm">
        <caption className="sr-only">
          {labelA} compared with {labelB} from {comparison.period.start} to {comparison.period.end}
        </caption>
        <thead className="bg-slate-50">
          <tr className="border-b border-slate-200">
            <th scope="col" className={`${headClass} text-left`}>Metric</th>
            <th scope="col" className={`${headClass} text-right`}>{labelA}</th>
            <th scope="col" className={`${headClass} text-right`}>{labelB}</th>
            <th scope="col" className={`${headClass} text-right`}>Difference</th>
            <th scope="col" className={`${headClass} text-right`}>Change</th>
            <th scope="col" className={`${headClass} text-left`}>
              Share
              <span className="ml-1 font-normal normal-case tracking-normal text-slate-700">
                (blue {labelA}, amber {labelB})
              </span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {comparison.metrics.map((metric) => (
            <ComparisonRow key={metric.key} metric={metric} labelA={labelA} labelB={labelB} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
