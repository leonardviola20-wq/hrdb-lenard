"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PlusIcon } from "@heroicons/react/24/outline";
import { PaymentsAgencyHeader } from "@/components/payments/shared/PaymentsAgencyHeader";
import { PaymentsEmployerTabs, type PaymentsTab } from "@/components/payments/shared/PaymentsEmployerTabs";
import { PaymentsCount } from "@/components/payments/sss/PaymentsCount";
import {
  SssPaymentsListCard,
  SSS_PAYMENTS_AMOUNT_LEFT,
  SSS_PAYMENTS_AMOUNT_WIDTH,
} from "@/components/payments/sss/SssPaymentsListCard";
import { useSssPaymentsData, type SssPaymentKind } from "@/components/payments/sss/useSssPaymentsData";
import { useSssPaymentsActions } from "@/components/payments/sss/useSssPaymentsActions";
import { rowAsReport } from "@/components/payments/sss/paymentsRowAdapter";
import { SssPaymentsDialogs } from "@/components/payments/sss/SssPaymentsDialogs";
import { matchesPaymentStatus, type PaymentStatusFilter } from "@/components/payments/sss/paymentsFilters";
import type { SssPaymentsRow } from "@/components/payments/sss/useSssPaymentsData";
import { startSssContributionCreateIntent } from "@/components/sss/contributions/sssContributionCreateIntent";
import { openDraftInEditor } from "@/components/sss/reports/routines/reportCrud";
import { formatMoney } from "@/components/sss/reports/shared/format";
import { sssPaymentsListHref, sssPaymentsNewReportHref, withQuery } from "@/lib/payments";
import { SSS_LOAN_LIST_PATH } from "@/lib/sssLoanEmployeeWorkflow";
import { ContributionTableDialog } from "@/components/sss/reports/dialogs/ReportDialogs";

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
  const [contributionTableOpen, setContributionTableOpen] = useState(false);
  const [busyDraftId, setBusyDraftId] = useState<number | null>(null);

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
  // Sum of the Amount column as displayed (cents-safe through scaled integers). Drafts are not payable yet.
  const currentAmountTotal = useMemo(
    () => filteredRows
      .filter((row) => row.status !== "DRAFT")
      .reduce((totalCents, row) => totalCents + Math.round(Number(row.amountDue || 0) * 100), 0) / 100,
    [filteredRows],
  );

  const kindLabel = kind === "LOAN" ? "Loan" : "Contribution";
  const tabs: PaymentsTab[] = [
    { key: "CONTRIBUTION", label: "Contribution", href: sssPaymentsListHref(employerId, "CONTRIBUTION") },
    { key: "LOAN", label: "Loan", href: sssPaymentsListHref(employerId, "LOAN") },
  ];

  const openNewReport = () => {
    if (!employerId) return;
    if (kind === "CONTRIBUTION") startSssContributionCreateIntent(employerId);
    router.push(sssPaymentsNewReportHref(employerId, kind));
  };

  // Draft rows are listed for the active tab only; opening one claims it and opens its editor directly.
  // Drafts with no employer yet can only belong to this generator, so they are listed here too.
  const draftFor = (row: SssPaymentsRow) => data.reportDrafts.find((savedDraft) => savedDraft.kind === row.kind
    && savedDraft.id === row.id
    && (savedDraft.employerId === null || String(savedDraft.employerId) === employerId));

  const continueDraft = async (row: SssPaymentsRow) => {
    const savedDraft = draftFor(row);
    if (!savedDraft) {
      data.setError("This draft is no longer available. Refresh the list and try again.");
      return;
    }
    setBusyDraftId(savedDraft.id);
    try {
      const destination = await openDraftInEditor(savedDraft, employerId, {
        setError: data.setError,
        setNotice: actions.setNotice,
      });
      if (!destination) return;
      if (savedDraft.kind === "CONTRIBUTION") startSssContributionCreateIntent(String(savedDraft.employerId ?? employerId));
      router.push(destination);
    } finally {
      setBusyDraftId(null);
    }
  };

  const newReportButton = (
    <button type="button" onClick={openNewReport} className="benefit-report-primary shrink-0">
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
          <span className="self-start flex items-center gap-2">
            {newReportButton}
          </span>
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
            <span className="hidden sm:inline-flex">{newReportButton}</span>
            <label htmlFor="sss-payments-status" className="sr-only">Payment status</label>
            <select id="sss-payments-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as PaymentStatusFilter)} className={selectClass}>
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PAID">Paid</option>
              <option value="UNPAID">Pending</option>
            </select>
            <label htmlFor="sss-payments-year" className="sr-only">Applicable year</label>
            <select id="sss-payments-year" value={activeYear} onChange={(event) => setYearFilter(event.target.value)} className={selectClass}>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            {kind === "CONTRIBUTION" && (
              <button
                type="button"
                onClick={() => setContributionTableOpen(true)}
                className="h-10 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-800 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Table
              </button>
            )}
            {kind === "LOAN" && (
              <Link
                href={withQuery(SSS_LOAN_LIST_PATH, { employerId, kind })}
                className="inline-flex h-10 shrink-0 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-800 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Loans
              </Link>
            )}
            <span className="ml-auto text-right text-xs font-semibold text-slate-700">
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
              onView={(row) => {
                if (row.status === "DRAFT") {
                  if (busyDraftId === null) void continueDraft(row);
                  return;
                }
                actions.setViewReport(rowAsReport(row));
              }}
              footer={
                <PaymentsCount
                  total={filteredRows.length}
                  noun={kind === "LOAN" ? "loan payments" : "contribution payments"}
                  amountTotal={formatMoney(currentAmountTotal)}
                  amountColumnLeft={SSS_PAYMENTS_AMOUNT_LEFT}
                  amountColumnWidth={SSS_PAYMENTS_AMOUNT_WIDTH}
                />
              }
            />
          )}
        </section>
      )}

      </section>
      <SssPaymentsDialogs actions={actions} canEditPayments={data.canEditPayments} />
      {contributionTableOpen && (
        <ContributionTableDialog
          onClose={() => setContributionTableOpen(false)}
          year={activeYear ? Number(activeYear) : new Date().getFullYear()}
        />
      )}
    </main>
  );
}
