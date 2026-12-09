"use client";

/** Footer count for a list card that renders every filtered row (no pagination). */
export function PaymentsCount({
  total,
  noun,
  amountTotal,
  amountRightInset,
}: {
  total: number;
  noun: string;
  amountTotal?: string;
  /** Width of the columns to the right of Amount, so the total's right edge matches that column. */
  amountRightInset?: number;
}) {
  return (
    <div className="benefit-report-footer pr-3">
      <span>{total === 0 ? `No ${noun}` : `Showing all ${total} ${noun}`}</span>
      {amountTotal !== undefined && (
        <span className="font-semibold text-slate-900" style={{ marginRight: amountRightInset ?? 0 }}>
          <span className="sr-only">Total amount </span>{amountTotal}
        </span>
      )}
    </div>
  );
}
