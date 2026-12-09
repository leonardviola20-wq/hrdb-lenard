"use client";

import ScrollableListTable from "@/components/ui/ScrollableListTable";
import SssContributionRowActions from "@/components/sss/contributions/SssContributionRowActions";
import type { ContributionReport } from "@/components/contribution-provider/types";
import { formatMoney, monthNames } from "@/components/sss/reports/shared/format";
import { PAYMENT_STATUS_TONE_CLASS, formatPaymentDate, paymentStatusLabel } from "./paymentsFilters";
import type { SssPaymentsRow } from "./useSssPaymentsData";

const headerCell = "px-3 py-2.5 font-semibold";
const rowCell = "px-3 py-2.5";

/**
 * Per-column widths in px, in render order. Edit a value here to resize one
 * column; the table's minimum width is the sum below (1106px).
 * Period 150 · PRN 230 · Emp 80 · Amount 130 · Status 100 · Pay Date 130 · Trans Ref# 150 · Actions 136
 */
export const SSS_PAYMENTS_COLUMNS = {
  period: 150,
  prn: 230,
  employees: 80,
  amount: 130,
  status: 100,
  payDate: 130,
  reference: 150,
  actions: 136,
} as const;

export const SSS_PAYMENTS_MIN_WIDTH = Object.values(SSS_PAYMENTS_COLUMNS).reduce((total, width) => total + width, 0);

/** Amount column position in `SSS_PAYMENTS_COLUMNS` order (0-based), used to align footer totals. */
export const SSS_PAYMENTS_AMOUNT_INDEX = 3;

/** Right inset of the Amount column = the widths after it, so a footer total lines up with it. */
export const SSS_PAYMENTS_AMOUNT_RIGHT_INSET = Object.values(SSS_PAYMENTS_COLUMNS)
  .slice(SSS_PAYMENTS_AMOUNT_INDEX + 1)
  .reduce((total, width) => total + width, 0) + 12;

/** Inline grid template: Tailwind cannot emit a runtime-built arbitrary class. */
const gridStyle = { gridTemplateColumns: Object.values(SSS_PAYMENTS_COLUMNS).map((width) => `${width}px`).join(" ") };
const grid = "grid";

/** Applicable period label, e.g. `DEC 2026`. */
export function formatPeriod(month: number, year: number): string {
  return `${monthNames[month - 1]?.slice(0, 3).toUpperCase() ?? ""} ${year}`;
}

/** Adapts a saved SSS report row into the shape the shared row-actions component expects. */
export function rowAsContribution(row: SssPaymentsRow): ContributionReport {
  return {
    id: row.id,
    employerName: row.employerName,
    employerAddress: row.employerAddress,
    employerSssNumber: row.employerSssNumber,
    sssBranch: row.sssBranch,
    prn: row.prn,
    applicableMonth: row.applicableMonth,
    applicableYear: row.applicableYear,
    amountDue: row.amountDue,
    amountPaid: row.amountPaid,
    payDate: row.payDate,
    paymentType: row.paymentType,
    transactionReference: row.transactionReference,
    entries: row.entries,
  };
}

/** Payments / SSS list card: Period, PRN, employees, amount, status, pay date, and row actions. */
export function SssPaymentsListCard({
  rows,
  canEditPayments,
  onView,
  onPayment,
  onEdit,
  onDelete,
  footer,
}: {
  rows: SssPaymentsRow[];
  canEditPayments: boolean;
  onView: (row: SssPaymentsRow) => void;
  onPayment: (row: SssPaymentsRow) => void;
  onEdit: (row: SssPaymentsRow) => void;
  onDelete: (row: SssPaymentsRow) => void;
  footer?: React.ReactNode;
}) {
  return (
    <ScrollableListTable
      ariaLabel="SSS payments"
      className="min-h-0 w-full flex-1 text-left text-sm"
      contentStyle={{ minWidth: SSS_PAYMENTS_MIN_WIDTH }}
      header={
        <div role="row" className={`${grid} bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600`} style={gridStyle}>
          <div role="columnheader" className={headerCell}>Period</div>
          <div role="columnheader" className={headerCell}>PRN</div>
          <div role="columnheader" className={`${headerCell} text-right`}>Emp</div>
          <div role="columnheader" className={`${headerCell} text-right`}>Amount</div>
          <div role="columnheader" className={headerCell}>Status</div>
          <div role="columnheader" className={headerCell}>Pay Date</div>
          <div role="columnheader" className={headerCell}>Trans Ref#</div>
          <div role="columnheader" className={`${headerCell} text-right`}><span className="sr-only">Actions</span></div>
        </div>
      }
      rowsClassName="divide-y divide-slate-100"
      footer={footer}
    >
      {rows.map((row) => {
        const status = paymentStatusLabel(row);
        return (
          <div key={`${row.kind}:${row.id}`} role="row" className={`${grid} text-slate-700 hover:bg-blue-50/40`} style={gridStyle}>
            <div role="cell" className={`${rowCell} whitespace-nowrap font-medium text-slate-900`}>
              {formatPeriod(row.applicableMonth, row.applicableYear)}
            </div>
            <div role="cell" className={`${rowCell} break-all font-mono text-xs`}>{row.prn || "—"}</div>
            <div role="cell" className={`${rowCell} text-right tabular-nums`}>{row.employeeCount}</div>
            <div role="cell" className={`${rowCell} whitespace-nowrap text-right tabular-nums font-semibold text-slate-900`}>{formatMoney(row.amountDue)}</div>
            <div role="cell" className={rowCell}>
              <span className={`inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${PAYMENT_STATUS_TONE_CLASS[status.tone]}`}>{status.label}</span>
            </div>
            <div role="cell" className={`${rowCell} whitespace-nowrap tabular-nums`}>{formatPaymentDate(row.payDate)}</div>
            <div role="cell" className={`${rowCell} max-w-[11rem] truncate font-mono text-xs`} title={row.transactionReference || undefined}>
              {row.transactionReference || "—"}
            </div>
            <div role="cell" className={`${rowCell} text-right`}>
              <SssContributionRowActions
                report={rowAsContribution(row)}
                canEditPayments={canEditPayments}
                onView={() => onView(row)}
                onPayment={() => onPayment(row)}
                onEdit={row.kind === "CONTRIBUTION" ? () => onEdit(row) : () => onView(row)}
                onDelete={() => onDelete(row)}
              />
            </div>
          </div>
        );
      })}
    </ScrollableListTable>
  );
}
