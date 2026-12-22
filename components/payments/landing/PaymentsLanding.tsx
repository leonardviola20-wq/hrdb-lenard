"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import PageHeader from "@/components/ui/PageHeader";
import ReportsDashboardAnalyticsCard from "@/components/reports-dashboard/ReportsDashboardAnalyticsCard";
import LoanPaymentAnalyticsCard from "@/components/reports-dashboard/LoanPaymentAnalyticsCard";
import { PaymentsEmployerSelect } from "@/components/payments/shared/PaymentsEmployerSelect";
import { EmployerAgencyPanel } from "@/components/payments/employer/EmployerAgencyPanel";
import { employerProviderNumber, parseEmployerId } from "@/components/payments/employer/employerProfile";
import { usePaymentsEmployerProfile } from "@/components/payments/employer/usePaymentsEmployerProfile";
import { PAYMENTS_AGENCIES, PAYMENTS_HOME_HREF, paymentsEmployersHref } from "@/lib/payments";

/**
 * `/payments` — the employer selector and analytics, then the confirmed
 * employer's profile. Confirming with OK opens the profile; its
 * `Payments > Employer` breadcrumb returns to the selector + analytics view.
 */
export default function PaymentsLanding({ initialEmployerId }: { initialEmployerId?: string }) {
  const router = useRouter();
  const initialId = parseEmployerId(initialEmployerId);
  const [employerId, setEmployerId] = useState(() => initialId);
  const [syncedInitialId, setSyncedInitialId] = useState(initialId);
  // Re-seed when the URL's `?employerId=` changes through client navigation.
  if (initialId !== syncedInitialId) {
    setSyncedInitialId(initialId);
    setEmployerId(initialId);
  }
  const [analyticsEmployerId, setAnalyticsEmployerId] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const { employers, employersLoading, employersError, employer, employerStatus, employerError } = usePaymentsEmployerProfile(employerId);

  const openEmployer = (value: string) => {
    const next = parseEmployerId(value);
    if (!next) {
      setConfirmError("Select an employer first.");
      return;
    }
    setConfirmError("");
    setEmployerId(next);
    router.replace(paymentsEmployersHref(next));
  };

  const closeEmployer = () => {
    setConfirmError("");
    setEmployerId("");
    setAnalyticsEmployerId("");
    router.replace(PAYMENTS_HOME_HREF);
  };

  const opened = Boolean(employerId);
  const address = employer ? employer.longAddress || employer.shortAddress : null;
  const employerName = employer?.name ?? employers.find((item) => String(item.id) === employerId)?.name ?? null;

  return (
    <main className="w-full flex-1 p-4 sm:p-6">
      {opened ? (
        <>
          <header className="page-header-surface mb-4 border-b border-slate-200 pb-4">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]">
              <Link
                href={PAYMENTS_HOME_HREF}
                onClick={closeEmployer}
                className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Payments
              </Link>
              <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
              <span aria-current="page">Employer</span>
            </nav>
            <div className="mt-3 flex min-w-0 items-start gap-4">
                {employer?.logo ? (
                  <img src={employer.logo} alt={`${employer.name} logo`} className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1.5 shadow-sm" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-600">No logo</div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{employerName || "Employer"}</h1>
                    {employer && (
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${employer.status.toLowerCase() === "active" ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-300" : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300"}`}>
                        {employer.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm">{address || "—"}</p>
                  <p className="mt-0.5 font-mono text-xs">{employer?.sss || "—"}</p>
                </div>
            </div>
          </header>

          {employerError && employerStatus === "error" && (
            <p role="alert" className="benefit-report-notice benefit-report-notice-error mb-4">{employerError}</p>
          )}
          {employerStatus === "not-found" && (
            <p role="alert" className="benefit-report-notice benefit-report-notice-error mb-4">
              This employer could not be found. Choose another employer on the Payments dashboard.
            </p>
          )}

          <section aria-label="Employer payments" className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {PAYMENTS_AGENCIES.map((option) => (
              <EmployerAgencyPanel
                key={option.key}
                agency={option.key}
                employerId={employerId}
                providerNumber={employerProviderNumber(employer, option.key)}
              />
            ))}
          </section>
        </>
      ) : (
        <>
          <PageHeader title="Payments" subtitle="Select an employer to open their profile, or review payment analytics." />

          <section aria-label="Employer filter" className="payments-filter-bar mb-4">
            <PaymentsEmployerSelect
              employers={employers}
              value={employerId}
              onChange={setEmployerId}
              onDraftChange={setAnalyticsEmployerId}
              onConfirm={openEmployer}
              confirmationLabel="OK"
              errorMessage="Select an employer first."
              confirmError={confirmError}
              loading={employersLoading}
            />
          </section>

          {employersError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{employersError}</p>}

          <ReportsDashboardAnalyticsCard employerId={analyticsEmployerId} />
          <LoanPaymentAnalyticsCard employerId={analyticsEmployerId} />
        </>
      )}
    </main>
  );
}
