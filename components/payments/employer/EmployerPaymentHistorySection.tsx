"use client";

import { formatPaymentDate, formatPeriodShort } from "@/components/payments/sss/paymentsFilters";
import type { EmployerPaymentRow } from "./employerPaymentSummary";

export type EmployerPaymentHistoryEntry = Pick<
  EmployerPaymentRow,
  "id" | "applicableMonth" | "applicableYear" | "amountPaid" | "payDate"
>;

export type EmployerPaymentHistoryState =
  | { status: "loading"; message: string }
  | { status: "error"; message: string }
  | {
      status: "ready";
      history: EmployerPaymentHistoryEntry[];
      emptyMessage: string;
      pending?: EmployerPaymentRow[];
      pendingCount?: number;
    };

function period(month: number, year: number) {
  const monthName = new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" });
  return `${monthName} ${year}`;
}

function money(value: string | null) {
  return value === null
    ? "—"
    : Number(value).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function EmployerPaymentHistorySection({
  title,
  state,
}: {
  title: string;
  state: EmployerPaymentHistoryState;
}) {
  return (
    <section aria-label={`${title} payment history`} className="min-w-0">
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      {state.status === "loading" ? (
        <p role="status" className="mt-2 text-xs text-slate-700">{state.message}</p>
      ) : state.status === "error" ? (
        <p role="alert" className="mt-2 text-xs text-rose-700">{state.message}</p>
      ) : state.history.length === 0 ? (
        <p className="mt-2 text-xs text-slate-700">{state.emptyMessage}</p>
      ) : (
        <table className="mt-2 w-full text-left text-xs text-slate-700">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-700">
            <tr className="grid grid-cols-2 sm:table-row">
              <th className="block px-3 py-2 text-left font-semibold sm:table-cell">Period Covered</th>
              <th className="hidden px-3 py-2 text-left font-semibold sm:table-cell">Pay Date</th>
              <th className="block px-3 py-2 text-right font-semibold sm:table-cell">
                <span className="sm:hidden">Amount</span>
                <span className="hidden sm:inline">Amount Paid</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {state.history.map((row) => (
              <tr key={row.id} className="grid grid-cols-2 border-t border-slate-100 first:border-t-0 sm:table-row">
                <td className="block px-3 py-2 sm:table-cell sm:px-3 sm:py-2">
                  <span className="sm:hidden">{formatPeriodShort(row.applicableMonth, row.applicableYear)}</span>
                  <span className="hidden sm:inline">{period(row.applicableMonth, row.applicableYear)}</span>
                </td>
                <td className="hidden sm:table-cell sm:px-3 sm:py-2">
                  {formatPaymentDate(row.payDate)}
                </td>
                <td className="block px-3 py-2 text-right tabular-nums sm:table-cell sm:px-3 sm:py-2">
                  <span className="font-semibold text-slate-900">{money(row.amountPaid)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {state.status === "ready" && (state.pendingCount ?? 0) > 0 && (
        <div className="mt-3">
          <h5 className="mb-1 text-xs font-semibold text-amber-900">Pending reports ({state.pendingCount})</h5>
          <ul className="divide-y divide-amber-100 border-t border-amber-200 text-xs text-slate-700">
            <li className="grid grid-cols-2 bg-amber-50/60 text-[10px] uppercase tracking-wide">
              <span className="px-3 py-2 font-semibold">Period Covered</span>
              <span className="px-3 py-2 text-right font-semibold">Amount</span>
            </li>
            {state.pending?.map((row) => (
              <li key={row.id} className="grid grid-cols-2 items-center">
                <span className="px-3 py-2">
                  <span className="sm:hidden">{formatPeriodShort(row.applicableMonth, row.applicableYear)}</span>
                  <span className="hidden sm:inline">{period(row.applicableMonth, row.applicableYear)}</span>
                  {row.manual ? " · Manual" : ""}
                </span>
                <span className="px-3 py-2 text-right tabular-nums">{money(row.amountDue)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
