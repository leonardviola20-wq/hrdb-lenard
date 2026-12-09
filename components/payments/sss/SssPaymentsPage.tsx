"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PlusIcon } from "@heroicons/react/24/outline";
import { PaymentsAgencyHeader } from "@/components/payments/shared/PaymentsAgencyHeader";
import { PaymentsEmployerTabs, type PaymentsTab } from "@/components/payments/shared/PaymentsEmployerTabs";
import { PaymentsCount } from "@/components/payments/sss/PaymentsCount";
import { SssPaymentsListCard, SSS_PAYMENTS_AMOUNT_RIGHT_INSET } from "@/components/payments/sss/SssPaymentsListCard";
import { useSssPaymentsData, type SssPaymentKind } from "@/components/payments/sss/useSssPaymentsData";
import { useSssPaymentsActions } from "@/components/payments/sss/useSssPaymentsActions";
import { rowAsReport } from "@/components/payments/sss/paymentsRowAdapter";
import { SssPaymentsDialogs } from "@/components/payments/sss/SssPaymentsDialogs";
import { matchesPaymentStatus, type PaymentStatusFilter } from "@/components/payments/sss/paymentsFilters";
import { startSssContributionCreateIntent } from "@/components/sss/contributions/sssContributionCreateIntent";
import { formatMoney } from "@/components/sss/reports/shared/format";
import { sssContributionNewHref, sssPaymentsListHref } from "@/lib/payments";

const selectClass = "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

export default function SssPaymentsPage({ initialEmployerId }: { initialEmployerId?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const employerId = searchParams.get("employerId") ?? initialEmployerId ?? "";
  const kind: SssPaymentKind = searchParams.get("kind") === "LOAN" ? "LOAN" : "CONTRIBUTION";

  const data = useSssPaymentsData(employerId);
  const actions = useSssPaymentsActions({ refresh: data.refresh });
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("ALL");
  const [yearFilter, setYearFilter] = useState("ALL");

  const kindRows = useMemo(() => data.rows.filter((row) => row.kind === kind), [data.rows, kind]);
  // The list shows one applicable year at a time (12 monthly reports max), newest first.
  const years = useMemo(
    () => [...new Set(kindRows.map((row) => String(row.applicableYear)))].sort((a, b) => Number(b) - Number(a)),
    [kindRows],
  );
  const activeYear = yearFilter === "ALL" ? (years[0] ?? "") : yearFilter;
  const filteredRows = useMemo(
    () => kindRows
      .filter((row) => matchesPaymentStatus(row, statusFilter))
      .filter((row) => String(row.applicableYear) === activeYear)
      .sort((a, b) => b.applicableMonth - a.applicableMonth || b.id - a.id),
    [kindRows, statusFilter, activeYear],
  );
  // Sum of the Amount column as displayed (cents-safe through scaled integers).
  const currentAmountTotal = useMemo(
    () => filteredRows.reduce((totalCents, row) => totalCents + Math.round(Number(row.amountDue || 0) * 100), 0) / 100,
    [filteredRows],
  );

  const kindLabel = kind === "LOAN" ? "Loan" : "Contribution";
  const tabs: PaymentsTab[] = [
    { key: "CONTRIBUTION", label: "Contribution", href: sssPaymentsListHref(employerId, "CONTRIBUTION") },
    { key: "LOAN", label: "Loan", href: sssPaymentsListHref(employerId, "LOAN") },
  ];

  // `New` opens the existing standalone editor. That URL is also the SSS list page,
  // so the one-time create intent must be set first or the user lands on the old list.
  // `from=sss-payments` makes the form return here after saving, drafting or cancelling.
  const openNewContribution = () => {
    if (!employerId) return;
    startSssContributionCreateIntent(employerId);
    router.push(sssContributionNewHref(employerId, { from: "sss-payments" }));
  };

  const newContributionButton = (
    <button type="button" onClick={openNewContribution} className="benefit-report-primary shrink-0">
      <PlusIcon aria-hidden="true" className="h-4 w-4" />
      New
    </button>
  );

  return (
    <main className="payments-page flex h-[calc(100dvh-8.5rem)] min-h-[26rem] max-h-[calc(100dvh-8.5rem)] w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden p-4 sm:p-6">
      <section aria-label="SSS" className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <PaymentsAgencyHeader
        agency="sss"
        title={`SSS Payments - ${kindLabel}`}
        subtitle={`${kindLabel} payments for the selected employer.`}
        employerName={data.employer?.name ?? null}
        employerAddress={data.employer ? data.employer.longAddress || data.employer.shortAddress : null}
        employerNumber={data.employer?.sss ?? null}
        breadcrumbTail={kindLabel}
        returnEmployerId={employerId}
      />

      {employerId && (
        <div className="relative z-20 flex shrink-0 flex-col gap-2 sm:hidden">
          <span className="self-start">{newContributionButton}</span>
          <PaymentsEmployerTabs
            agency="sss"
            selectedEmployerId={employerId}
            tabs={tabs}
            activeTab={kind}
            variant="underline"
          />
        </div>
      )}

      {(data.employerError || data.error || actions.actionError) && (
        <p role="alert" className="benefit-report-notice benefit-report-notice-error">{data.employerError || data.error || actions.actionError}</p>
      )}

      <div className="hidden sm:block">
        <PaymentsEmployerTabs
          agency="sss"
          selectedEmployerId={employerId}
          tabs={tabs}
          activeTab={kind}
          variant="underline"
        />
      </div>

      {!employerId ? (
        <section className="benefit-report-panel p-6">
          <h2 className="text-lg font-bold text-slate-900">Select an employer</h2>
          <p className="mt-1 text-sm text-slate-700">Choose an employer on the Payments dashboard to view SSS {kind === "LOAN" ? "loan" : "contribution"} payments.</p>
        </section>
      ) : (
        <section aria-label="SSS payments list" className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="benefit-report-toolbar border-b border-slate-200 py-2.5">
            <span className="hidden sm:inline-flex">{newContributionButton}</span>
            <label htmlFor="sss-payments-status" className="sr-only">Payment status</label>
            <select id="sss-payments-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as PaymentStatusFilter)} className={selectClass}>
              <option value="ALL">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Pending</option>
            </select>
            <label htmlFor="sss-payments-year" className="sr-only">Applicable year</label>
            <select id="sss-payments-year" value={activeYear} onChange={(event) => setYearFilter(event.target.value)} className={selectClass}>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            <span className="text-xs font-semibold text-slate-700 sm:ml-auto">
              {kind === "LOAN" ? "Loan payments" : "Contribution payments"} · {filteredRows.length} record{filteredRows.length === 1 ? "" : "s"}
            </span>
          </div>

          {data.loading ? (
            <p role="status" className="p-6 text-sm text-slate-700">Loading SSS payments...</p>
          ) : filteredRows.length === 0 ? (
            <p role="status" className="p-6 text-sm text-slate-700">No {kind === "LOAN" ? "loan" : "contribution"} payments found for this employer.</p>
          ) : (
            <SssPaymentsListCard
              rows={filteredRows}
              canEditPayments={data.canEditPayments}
              onView={(row) => actions.setViewReport(rowAsReport(row))}
              onPayment={actions.openPayment}
              onEdit={actions.openEdit}
              onDelete={(row) => actions.setDeleteTarget(rowAsReport(row))}
              footer={
                <PaymentsCount
                  total={filteredRows.length}
                  noun={kind === "LOAN" ? "loan payments" : "contribution payments"}
                  amountTotal={formatMoney(currentAmountTotal)}
                  amountRightInset={SSS_PAYMENTS_AMOUNT_RIGHT_INSET}
                />
              }
            />
          )}
        </section>
      )}

      </section>
      <SssPaymentsDialogs actions={actions} />
    </main>
  );
}
