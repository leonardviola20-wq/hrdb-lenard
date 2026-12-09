"use client";

import Link from "next/link";
import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import type { PaymentsAgency } from "@/lib/payments";
import { formatPaymentDate } from "@/components/payments/sss/paymentsFilters";
import { useEmployerPaymentSummary } from "./useEmployerPaymentSummary";
import { employerAgencyLinks } from "./employerAgencyLinks";

const money = (value: string | null) => Number(value ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const period = (month: number, year: number) => `${new Date(2000, month - 1, 1).toLocaleString("en", { month: "short" })} ${year}`;

/** One agency's payment history + pending reports for the selected employer. */
export function EmployerAgencyPanel({
  agency,
  employerId,
  providerNumber,
}: {
  agency: PaymentsAgency;
  employerId: string;
  providerNumber: string | null;
}) {
  const { data, error } = useEmployerPaymentSummary(agency, employerId);
  const meta = employerAgencyLinks[agency];
  const primaryHref = meta.primary.href(employerId);

  return (
    <section aria-labelledby={`employer-${agency}-title`} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-2">
        <div className="min-w-0">
          <h2 id={`employer-${agency}-title`} className="text-base font-bold text-slate-900">{meta.label}</h2>
          <p className="mt-0.5 font-mono text-xs text-slate-600">{providerNumber || "—"}</p>
        </div>
        <Link
          href={primaryHref}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Open {meta.label}
          <ArrowTopRightOnSquareIcon aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </header>

      <div className="mt-3 space-y-4 text-xs text-slate-700">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Payment history</h3>
          {!data ? (
            error ? <p role="alert" className="text-rose-700">{error}</p> : <p role="status">Loading payment summary...</p>
          ) : data.history.length === 0 ? (
            <p>No payment history.</p>
          ) : (
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="text-[10px] uppercase tracking-wide text-slate-600">
                  <th className="pb-1 font-semibold">Period</th>
                  <th className="pb-1 font-semibold">Pay date</th>
                  <th className="pb-1 text-right font-semibold">Amount paid</th>
                </tr>
              </thead>
              <tbody>
                {data.history.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="py-1.5">{period(row.applicableMonth, row.applicableYear)}</td>
                    <td className="py-1.5 tabular-nums">{formatPaymentDate(row.payDate)}</td>
                    <td className="py-1.5 text-right tabular-nums">{money(row.amountPaid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {data && data.pendingCount > 0 && (
          <div>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
              <h3 className="text-sm font-semibold text-amber-900">Pending reports ({data.pendingCount})</h3>
              <Link href={primaryHref} className="font-semibold text-blue-800 hover:underline">View all</Link>
            </div>
            <ul className="divide-y divide-amber-100">
              {data.pending.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-2 py-1.5">
                  <span>
                    {period(row.applicableMonth, row.applicableYear)}
                    {row.kind === "LOAN" ? " · Loan" : ""}
                    {row.manual ? " · Manual" : ""}
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="sr-only">Amount due </span>{money(row.amountDue)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
