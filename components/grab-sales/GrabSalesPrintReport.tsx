"use client";

import {
  buildGrabSalesComparison,
  buildGrabSalesDailyRows,
  buildGrabSalesMonthlyRows,
  formatGrabSaleMoney,
  grabSaleComparisonLabel,
  groupGrabSalesDailyRowsByMonth,
  sumGrabSaleEntries,
  type GrabSaleDateRange,
  type GrabSaleEntry,
} from "@/lib/grab-sales";

export type GrabSalesPrintScope = "monthly" | "yearly";

/** Period covered by the report (date-only YYYY-MM-DD strings). */
export type GrabSalesPrintPeriod = GrabSaleDateRange;

export type GrabSalesPrintData = {
  scope: GrabSalesPrintScope;
  period: GrabSalesPrintPeriod;
  branch: string | null;
  employerName: string | null;
  employerAddress: string | null;
  entries: GrabSaleEntry[];
};

/** Branch-vs-branch print request: both branches are scoped over one period.
 *  `entries` is optional so the same request type works both as the print
 *  instruction and as the rendered snapshot the hook fills in. */
export type GrabSalesComparisonPrintRequest = {
  scope: GrabSalesPrintScope;
  period: GrabSalesPrintPeriod;
  branchA: string;
  branchB: string;
  entries?: GrabSaleEntry[];
};

/** Single-branch print instruction: which branch/employer to scope the fetch to. */
export type GrabSalesPrintBranchRequest = {
  scope: GrabSalesPrintScope;
  period: GrabSalesPrintPeriod;
  branch: string;
  employerId: string;
};

/** Everything the print hook can be asked to print. */
export type GrabSalesPrintRequest = GrabSalesPrintBranchRequest | GrabSalesComparisonPrintRequest;

/** Everything the print overlay can render: a single-branch report or a comparison. */
export type GrabSalesPrintSnapshot = GrabSalesPrintData | GrabSalesComparisonPrintRequest;

function isComparisonSnapshot(
  snapshot: GrabSalesPrintSnapshot,
): snapshot is GrabSalesComparisonPrintRequest {
  return "branchA" in snapshot;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Formats an ISO date-only value as `MM/DD/YYYY` (the long form used by comparison headers). */
export function formatGrabSalePrintLongDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${month}/${day}/${year}`;
}

/** "March 2026" — the annual period wording shared by the branch and comparison sheets. */
export function formatGrabSalePrintMonthYear(value: string): string {
  return `${MONTH_NAMES[Number(value.slice(5, 7)) - 1]} ${value.slice(0, 4)}`;
}

/** Signed money for print: `1,234.50` / `-1,234.50` (ASCII minus so print stays unambiguous). */
export function formatGrabSalePrintSigned(value: number): string {
  return `${value < 0 ? "-" : ""}${formatGrabSaleMoney(Math.abs(value))}`;
}

/** Signed percentage change for print, or an em dash when the base is zero. */
export function formatGrabSalePrintChange(changePct: number | null): string {
  if (changePct === null) return "—";
  const rounded = Math.round(changePct * 10) / 10;
  return `${rounded > 0 ? "+" : rounded < 0 ? "-" : ""}${Math.abs(rounded).toFixed(1)}%`;
}

function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? value.slice(0, 10) : String(value).slice(0, 10);
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year.slice(2)}`;
}

function periodLabel(data: GrabSalesPrintData): string {
  const { start, end } = data.period;
  if (data.scope === "yearly") {
    const label = (date: string) => `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
    return `${label(start)} – ${label(end)}`;
  }
  if (start === end) return formatDate(start);
  if (start.slice(0, 4) === end.slice(0, 4)) {
    return `${formatDate(start)} – ${formatDate(end)}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Print-only Grab Sales report. Hidden on screen; the #grab-sales-print-overlay print rules reveal it. */
export function GrabSalesPrintReport({ data }: { data: GrabSalesPrintSnapshot }) {
  if (isComparisonSnapshot(data)) return <GrabSalesComparisonPrintReport data={data} />;
  return <GrabSalesBranchPrintReport data={data} />;
}

/** Branch-vs-branch comparison sheet: one table of metrics for two branches over the same period. */
function GrabSalesComparisonPrintReport({ data }: { data: GrabSalesComparisonPrintRequest }) {
  const entries = data.entries ?? [];
  const comparison = buildGrabSalesComparison(entries, data);
  const labelA = grabSaleComparisonLabel(data.branchA);
  const labelB = grabSaleComparisonLabel(data.branchB);
  const { start, end } = data.period;
  const verdict =
    comparison.metrics.find((metric) => metric.key === "totalEarnings")?.diff ?? 0;
  return (
    <div id="grab-sales-print-overlay" className="grab-sales-print-report">
      <section className="grab-sales-print-month-page">
        <header className="grab-sales-print-header">
          <h1>Grab Sales Branch Comparison</h1>
          <p className="grab-sales-print-meta">{labelA} vs {labelB}</p>
          <p className="grab-sales-print-meta grab-sales-print-month-label">Period Covered</p>
          <p className="grab-sales-print-period">
            {formatGrabSalePrintLongDate(start)} – {formatGrabSalePrintLongDate(end)}
          </p>
          <p className="grab-sales-print-meta">
            {formatGrabSalePrintMonthYear(start)} – {formatGrabSalePrintMonthYear(end)}
          </p>
        </header>
        <table className="grab-sales-print-table grab-sales-print-comparison-table">
          <thead>
            <tr>
              <th className="grab-sales-print-comparison-col-metric">Metric</th>
              <th className="grab-sales-print-col-money">{labelA}</th>
              <th className="grab-sales-print-col-money">{labelB}</th>
              <th className="grab-sales-print-col-money">Difference</th>
              <th className="grab-sales-print-col-money">Change</th>
            </tr>
          </thead>
          <tbody>
            {comparison.metrics.map((metric) => {
              const format = metric.unit === "money" ? formatGrabSaleMoney : (value: number) => String(value);
              return (
                <tr key={metric.key}>
                  <td className="grab-sales-print-comparison-col-metric">{metric.label}</td>
                  <td className="grab-sales-print-col-money">{format(metric.a)}</td>
                  <td className="grab-sales-print-col-money">{format(metric.b)}</td>
                  <td className="grab-sales-print-col-money">
                    {metric.unit === "money" ? formatGrabSalePrintSigned(metric.diff) : metric.diff}
                  </td>
                  <td className="grab-sales-print-col-money">{formatGrabSalePrintChange(metric.changePct)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="grab-sales-print-footnote">
          {verdict === 0
            ? `${labelA} and ${labelB} have the same total earnings for the covered period. `
            : `${verdict > 0 ? labelA : labelB} leads by ${formatGrabSaleMoney(Math.abs(verdict))} in total earnings. `}
          {entries.length === 0 ? `No entries recorded from ${start} to ${end}. ` : `${entries.length} entries in the covered period. `}
          Commission is 15% of Order Value less Merchant Promo · Printed: {new Date().toLocaleString()}
        </p>
      </section>
    </div>
  );
}

function GrabSalesBranchPrintReport({ data }: { data: GrabSalesPrintData }) {
  const totals = sumGrabSaleEntries(data.entries);
  const isAnnual = data.scope === "yearly";
  // Annual summaries share one table; only daily reports paginate per month.
  const monthlyRows = isAnnual
    ? buildGrabSalesMonthlyRows(data.entries, data.period.start, data.period.end)
    : [];
  const sections = isAnnual
    ? [{ year: Number(data.period.start.slice(0, 4)), month: Number(data.period.start.slice(5, 7)), rows: [] }]
    : groupGrabSalesDailyRowsByMonth(buildGrabSalesDailyRows(data.entries, data.period.start, data.period.end));
  return (
    <div id="grab-sales-print-overlay" className="grab-sales-print-report">
      {sections.map((section, index) => {
        const sectionEntries = section.rows
          .map((row) => row.entry)
          .filter((entry): entry is GrabSaleEntry => entry !== null);
        const sectionTotals = isAnnual
          ? totals
          : sumGrabSaleEntries(sectionEntries);
        const isLast = index === sections.length - 1;
        return (
          <section key={`${section.year}-${section.month}`} className="grab-sales-print-month-page">
            <header className="grab-sales-print-header">
              <h1>{isAnnual ? "Grab Sales Annual Report" : "Grab Sales Daily Report"}</h1>
              <p className="grab-sales-print-meta">{data.branch ?? "All branches"}</p>
              <p className="grab-sales-print-meta">{data.employerAddress?.trim() || "Address not set"}</p>
              <p className="grab-sales-print-meta grab-sales-print-month-label">Period Covered</p>
              <p className="grab-sales-print-period">{periodLabel(data)}</p>
              {!isAnnual && (
                <p className="grab-sales-print-meta grab-sales-print-month-label">
                  {MONTH_NAMES[section.month - 1]} {section.year}
                </p>
              )}
            </header>
            <table className="grab-sales-print-table">
              <thead>
                <tr>
                  <th className="grab-sales-print-col-date">{isAnnual ? "Month" : "Date"}</th>
                  <th className="grab-sales-print-col-num"># Orders</th>
                  <th className="grab-sales-print-col-money">Order Value</th>
                  <th className="grab-sales-print-col-money">Commission 15%</th>
                  <th className="grab-sales-print-col-money">Merchant Promo</th>
                  <th className="grab-sales-print-col-money">Adjustments</th>
                  <th className="grab-sales-print-col-money">Total Earnings</th>
                </tr>
              </thead>
              <tbody>
                {isAnnual
                  ? monthlyRows.map((month) => {
                      const monthTotals = sumGrabSaleEntries(month.entries);
                      return (
                      <tr key={`${month.year}-${month.month}`}>
                        <td className="grab-sales-print-col-date">{month.label}</td>
                        <td className="grab-sales-print-col-num">{monthTotals.numberOfOrders}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(monthTotals.orderValue)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(monthTotals.commission)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(monthTotals.merchantPromo)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(monthTotals.adjustments)}</td>
                        <td className="grab-sales-print-col-money grab-sales-print-col-total">{formatGrabSaleMoney(monthTotals.totalEarnings)}</td>
                      </tr>
                      );
                    })
                  : section.rows.map((row) => (
                      <tr key={row.date}>
                        <td className="grab-sales-print-col-date">{formatDate(row.date)}</td>
                        <td className="grab-sales-print-col-num">{row.entry?.numberOfOrders ?? 0}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(row.entry?.orderValue ?? 0)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(row.entry?.commission ?? 0)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(row.entry?.merchantPromo ?? 0)}</td>
                        <td className="grab-sales-print-col-money">{formatGrabSaleMoney(row.entry?.adjustments ?? 0)}</td>
                        <td className="grab-sales-print-col-money grab-sales-print-col-total">{formatGrabSaleMoney(row.entry?.totalEarnings ?? 0)}</td>
                      </tr>
                    ))}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={2} className="grab-sales-print-total-label">
                    Total ({sectionTotals.numberOfOrders} orders)
                  </th>
                  <th className="grab-sales-print-col-money">{formatGrabSaleMoney(sectionTotals.orderValue)}</th>
                  <th className="grab-sales-print-col-money">{formatGrabSaleMoney(sectionTotals.commission)}</th>
                  <th className="grab-sales-print-col-money">{formatGrabSaleMoney(sectionTotals.merchantPromo)}</th>
                  <th className="grab-sales-print-col-money">{formatGrabSaleMoney(sectionTotals.adjustments)}</th>
                  <th className="grab-sales-print-col-money grab-sales-print-col-total">{formatGrabSaleMoney(sectionTotals.totalEarnings)}</th>
                </tr>
              </tfoot>
            </table>
            <p className="grab-sales-print-footnote">
              {data.employerName ? `${data.employerName} · ` : ""}
              {isAnnual ? `${data.entries.length} entries in the covered period` : `${sectionEntries.length} entries in ${MONTH_NAMES[section.month - 1]} ${section.year}`}
              {" · "}Commission is 15% of Order Value less Merchant Promo ·
              Printed: {new Date().toLocaleString()}
              {isLast ? ` · Grand total earnings: ${formatGrabSaleMoney(totals.totalEarnings)}` : ""}
            </p>
          </section>
        );
      })}
    </div>
  );
}
