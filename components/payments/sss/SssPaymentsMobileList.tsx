"use client";

import type { ReactNode } from "react";
import { formatMoney } from "@/components/payments/sss/reports/shared/format";
import { formatPeriodShort } from "./paymentsFilters";
import type { SssPaymentsRow } from "./useSssPaymentsData";

export default function SssPaymentsMobileList({
  rows,
  onView,
  footer,
}: {
  rows: SssPaymentsRow[];
  onView: (row: SssPaymentsRow) => void;
  footer?: ReactNode;
}) {
  return (
    <section aria-label="SSS payments mobile list" className="flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:hidden">
      <div className="grid shrink-0 grid-cols-2 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-700">
        <span className="px-3 py-2.5 font-semibold">Period Covered</span>
        <span className="px-3 py-2.5 text-right font-semibold">Amount</span>
      </div>
      <ul aria-label="SSS payment reports" className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
        {rows.map((row) => {
          const period = formatPeriodShort(row.applicableMonth, row.applicableYear);
          return (
            <li key={`${row.kind}:${row.status}:${row.id}`}>
              <button
                type="button"
                aria-label={row.status === "DRAFT"
                  ? `Continue SSS ${row.kind === "CONTRIBUTION" ? "contribution" : "loan"} draft for ${period}`
                  : `View SSS ${row.kind === "CONTRIBUTION" ? "contribution" : "loan"} report for ${period}`}
                aria-haspopup={row.status === "DRAFT" ? undefined : "dialog"}
                onClick={() => onView(row)}
                className="grid w-full grid-cols-2 items-center text-left text-sm text-slate-700 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
              >
                <span className="flex items-center gap-2 px-3 py-2.5 whitespace-nowrap font-medium text-slate-900">
                  {period}
                  {row.status === "DRAFT" && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-900">Draft</span>}
                </span>
                <span className="px-3 py-2.5 whitespace-nowrap text-right tabular-nums font-semibold text-slate-900">{formatMoney(row.amountDue)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {footer && <div className="shrink-0">{footer}</div>}
    </section>
  );
}
