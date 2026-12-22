"use client";

import ScrollableListTable from "@/components/ui/ScrollableListTable";
import { formatMoney } from "@/components/payments/sss/reports/shared/format";
import { PAYMENT_STATUS_TONE_CLASS, formatPaymentDate, formatPeriod, paymentStatusLabel } from "./paymentsFilters";
import type { SssPaymentsRow } from "./useSssPaymentsData";
import SssPaymentsMobileList from "./SssPaymentsMobileList";

const headerCell = "px-3 py-2.5 font-semibold";
const rowCell = "px-3 py-2.5";

/**
 * Per-column widths in px, in render order. Edit a value here to resize one
 * column; the table's minimum width is the sum below (970px).
 * Period 150 · PRN 230 · Trans Ref# 150 · Emp 80 · Pay Date 130 · Status 100 · Amount 130
 */
export const SSS_PAYMENTS_COLUMNS = {
  period: 150,
  prn: 230,
  reference: 150,
  employees: 80,
  payDate: 130,
  status: 100,
  amount: 130,
} as const;

export const SSS_PAYMENTS_MIN_WIDTH = Object.values(SSS_PAYMENTS_COLUMNS).reduce((total, width) => total + width, 0);

/** Amount column position in `SSS_PAYMENTS_COLUMNS` order (0-based), used to align footer totals. */
export const SSS_PAYMENTS_AMOUNT_INDEX = 6;

/** Fixed horizontal bounds of the Amount column, used to align the footer at any card width. */
export const SSS_PAYMENTS_AMOUNT_LEFT = Object.values(SSS_PAYMENTS_COLUMNS)
  .slice(0, SSS_PAYMENTS_AMOUNT_INDEX)
  .reduce((total, width) => total + width, 0);
export const SSS_PAYMENTS_AMOUNT_WIDTH = SSS_PAYMENTS_COLUMNS.amount;

/** Inline grid template: Tailwind cannot emit a runtime-built arbitrary class. */
const gridStyle = { gridTemplateColumns: Object.values(SSS_PAYMENTS_COLUMNS).map((width) => `${width}px`).join(" ") };
const grid = "grid";

/** Payments / SSS list card: full report details on desktop and a compact mobile view. */
export function SssPaymentsListCard({
  rows,
  onView,
  footer,
}: {
  rows: SssPaymentsRow[];
  onView: (row: SssPaymentsRow) => void;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <div key="desktop" className="hidden min-h-0 w-full flex-1 sm:flex">
        <ScrollableListTable
          ariaLabel="SSS payments"
          className="min-h-0 w-full flex-1 text-left text-sm"
          contentStyle={{ minWidth: SSS_PAYMENTS_MIN_WIDTH }}
          header={
            <div role="row" className={`${grid} bg-slate-50 text-[11px] uppercase tracking-wide text-slate-700`} style={gridStyle}>
              <div role="columnheader" className={headerCell}>Period</div>
              <div role="columnheader" className={headerCell}>PRN</div>
              <div role="columnheader" className={headerCell}>Trans Ref#</div>
              <div role="columnheader" className={`${headerCell} text-right`}>Emp</div>
              <div role="columnheader" className={headerCell}>Pay Date</div>
              <div role="columnheader" className={headerCell}>Status</div>
              <div role="columnheader" className={`${headerCell} text-right`}>Amount</div>
            </div>
          }
          rowsClassName="divide-y divide-slate-100"
          footer={footer}
        >
          {rows.map((row) => {
            const status = paymentStatusLabel(row);
            const period = formatPeriod(row.applicableMonth, row.applicableYear);
            const viewLabel = row.status === "DRAFT"
              ? `Continue SSS ${row.kind === "CONTRIBUTION" ? "contribution" : "loan"} draft for ${period}`
              : `View SSS ${row.kind === "CONTRIBUTION" ? "contribution" : "loan"} report for ${period}`;
            return (
              <div
                key={`${row.kind}:${row.status}:${row.id}`}
                role="row"
                tabIndex={0}
                aria-label={viewLabel}
                onClick={() => onView(row)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onView(row);
                  }
                }}
                className={`${grid} cursor-pointer text-slate-700 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500`}
                style={gridStyle}
              >
                <div role="cell" className={`${rowCell} whitespace-nowrap font-medium text-slate-900`}>
                  {period}
                </div>
                <div role="cell" className={`${rowCell} break-all font-mono text-xs`}>{row.prn || "—"}</div>
                <div role="cell" className={`${rowCell} max-w-[11rem] truncate font-mono text-xs`} title={row.transactionReference || undefined}>
                  {row.transactionReference || "—"}
                </div>
                <div role="cell" className={`${rowCell} text-right tabular-nums`}>{row.employeeCount}</div>
                <div role="cell" className={`${rowCell} whitespace-nowrap tabular-nums`}>{formatPaymentDate(row.payDate)}</div>
                <div role="cell" className={rowCell}>
                  <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${PAYMENT_STATUS_TONE_CLASS[status.tone]}`}>{status.label}</span>
                </div>
                <div role="cell" className={`${rowCell} whitespace-nowrap text-right tabular-nums font-semibold text-slate-900`}>{formatMoney(row.amountDue)}</div>
              </div>
            );
          })}
        </ScrollableListTable>
      </div>
      <SssPaymentsMobileList rows={rows} onView={onView} footer={footer} />
    </>
  );
}
