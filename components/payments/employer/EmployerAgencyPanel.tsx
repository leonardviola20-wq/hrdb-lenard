"use client";

import Link from "next/link";
import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import type { PaymentsAgency } from "@/lib/payments";
import { useEmployerPaymentSummary } from "./useEmployerPaymentSummary";
import { EmployerPaymentHistorySection, type EmployerPaymentHistoryState } from "./EmployerPaymentHistorySection";
import EmployerLoanPanel from "./EmployerLoanPanel";
import { employerAgencyLinks } from "./employerAgencyLinks";
import type { EmployerPaymentSummary } from "./employerPaymentSummary";

function historyState(
  data: EmployerPaymentSummary | undefined,
  error: string | undefined,
  category: "contribution" | "loan",
): EmployerPaymentHistoryState {
  if (error) return { status: "error", message: error };
  if (!data) return { status: "loading", message: "Loading payment history..." };
  if (category === "contribution") {
    return {
      status: "ready",
      history: data.history,
      emptyMessage: "No contribution payment history.",
      pending: data.pending,
      pendingCount: data.pendingCount,
    };
  }
  return {
    status: "ready",
    history: data.loanHistory,
    emptyMessage: "No loan payment history.",
    pending: data.loanPending,
    pendingCount: data.loanPendingCount,
  };
}

/** One agency's main card, with contribution and (where supported) loan histories. */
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
    <section aria-labelledby={`employer-${agency}-title`} className="flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="min-w-0">
          <h2 id={`employer-${agency}-title`} className="text-base font-bold text-slate-900">{meta.label}</h2>
          <p className="mt-0.5 font-mono text-xs text-slate-700">{providerNumber || "—"}</p>
        </div>
        <Link
          href={primaryHref}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Open {meta.label}
          <ArrowTopRightOnSquareIcon aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>
      </header>

      <div className="mt-3 flex flex-1 flex-col">
        <div role="group" aria-label="Payment history lists" className="flex-1 rounded-lg border border-slate-200 bg-white p-3">
          <EmployerPaymentHistorySection
            title="Contribution"
            state={historyState(data, error, "contribution")}
          />
          {agency === "sss" && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <EmployerLoanPanel employerId={employerId} />
            </div>
          )}
          {agency === "pagibig" && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <EmployerPaymentHistorySection
                title="Loans"
                state={historyState(data, error, "loan")}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
