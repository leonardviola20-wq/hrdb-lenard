"use client";

import { useEffect, useState } from "react";
import {
  isLoanPaymentAnalytics,
  type LoanPaymentAnalytics,
  type LoanPaymentProvider,
} from "@/lib/loanPaymentAnalytics";
import LoanPaymentGroupedChart from "@/components/reports-dashboard/LoanPaymentGroupedChart";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; analytics: LoanPaymentAnalytics };

const providerDetails: Record<LoanPaymentProvider, { label: string; accent: string; tint: string }> = {
  SSS: { label: "SSS", accent: "border-blue-700", tint: "bg-blue-50" },
  PAGIBIG: { label: "Pag-IBIG", accent: "border-emerald-700", tint: "bg-emerald-50" },
};

function currency(value: string): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(Number(value));
}

export default function LoanPaymentAnalyticsCard({ employerId }: { employerId: string }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (employerId) params.set("employerId", employerId);

    fetch(`/api/reports/loan-payments/analytics?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Unable to load loan payment analytics";
          throw new Error(message);
        }
        if (
          !payload
          || typeof payload !== "object"
          || !("analytics" in payload)
          || !isLoanPaymentAnalytics(payload.analytics)
        ) {
          throw new Error("Loan payment analytics response is invalid");
        }
        return payload.analytics;
      })
      .then((analytics) => {
        if (!controller.signal.aborted) setState({ status: "ready", analytics });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "Unable to load loan payment analytics",
        });
      });

    return () => controller.abort();
  }, [employerId]);

  return (
    <div className="mt-5 w-full">
      {state.status === "loading" && <p role="status" className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">Loading loan payment analytics...</p>}
      {state.status === "error" && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{state.message}</p>}
      {state.status === "ready" && <LoanPaymentAnalyticsView analytics={state.analytics} />}
    </div>
  );
}

function LoanPaymentAnalyticsView({ analytics }: { analytics: LoanPaymentAnalytics }) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {(["SSS", "PAGIBIG"] as const).map((provider) => (
        <LoanProviderAnalytics key={provider} provider={provider} analytics={analytics} />
      ))}
    </div>
  );
}

function LoanProviderAnalytics({
  provider,
  analytics,
}: {
  provider: LoanPaymentProvider;
  analytics: LoanPaymentAnalytics;
}) {
  const details = providerDetails[provider];
  const metric = analytics.providers[provider];
  const years = analytics.years.filter((year) =>
    year.months.some((month) => month.providers[provider].reportCount > 0));

  return (
    <article aria-labelledby={`${provider.toLowerCase()}-loan-analytics-title`} className="min-w-0 space-y-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 id={`${provider.toLowerCase()}-loan-analytics-title`} className="text-base font-bold text-slate-900">{details.label} Loan Payments</h3>
      <div className="grid grid-cols-2 gap-2">
        <SummaryCard
          accent={details.accent}
          tint={details.tint}
          title="Total paid"
          value={currency(metric.amountPaid)}
          detail={`${metric.reportCount} paid ${metric.reportCount === 1 ? "report" : "reports"}`}
        />
        <SummaryCard
          accent={details.accent}
          tint={details.tint}
          title="Reports"
          value={metric.reportCount.toLocaleString("en-PH")}
          detail="with a recorded payment"
        />
      </div>
      {years.length > 0 ? (
        <LoanPaymentGroupedChart years={years} provider={provider} />
      ) : (
        <p className="py-2 text-center text-xs text-slate-700">No paid {details.label} loan reports found.</p>
      )}
    </article>
  );
}

function SummaryCard({
  accent,
  tint,
  title,
  value,
  detail,
}: {
  accent: string;
  tint: string;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={`min-w-0 rounded-lg border-2 ${accent} ${tint} p-2.5 shadow-sm`}>
      <h4 className="min-h-8 text-xs font-semibold leading-4 text-slate-700">{title}</h4>
      <p className="mt-1 break-words text-sm font-bold tabular-nums text-slate-950 sm:text-base">{value}</p>
      <p className="mt-1 text-[11px] leading-4 text-slate-700">{detail}</p>
    </div>
  );
}
