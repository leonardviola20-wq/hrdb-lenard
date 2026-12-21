"use client";

/** Footer count for a list card that renders every filtered row (no pagination). */
export function PaymentsCount({
  total,
  noun,
  amountTotal,
  amountColumnLeft,
  amountColumnWidth,
}: {
  total: number;
  noun: string;
  amountTotal?: string;
  amountColumnLeft?: number;
  amountColumnWidth?: number;
}) {
  return (
    <div className="benefit-report-footer relative">
      <span>{total === 0 ? `No ${noun}` : `Showing all ${total} ${noun}`}</span>
      {amountTotal !== undefined && (
        <>
          <span
            className="absolute inset-y-0 hidden items-center justify-end pr-3 text-sm font-semibold tabular-nums text-slate-900 sm:flex"
            style={{ left: amountColumnLeft, width: amountColumnWidth, boxSizing: "border-box" }}
          >
            <span className="sr-only">Total amount </span>{amountTotal}
          </span>
          <span className="text-sm font-semibold tabular-nums text-slate-900 sm:hidden">
            <span className="sr-only">Total amount </span>{amountTotal}
          </span>
        </>
      )}
    </div>
  );
}
