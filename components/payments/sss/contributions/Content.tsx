"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { useRouter, useSearchParams } from "next/navigation";
import SssReportsPage from "@/components/payments/sss/reports/SssReportsPage";
import ContributionProviderPanel from "@/components/payments/sss/contributions/SssContributionPanel";
import { useContributionProviderData } from "@/components/payments/sss/contributions/useSssContributionData";
import {
  activateSssContributionCreateIntent,
  clearSssContributionCreateIntent,
  hasSssContributionCreateIntent,
  subscribeToSssContributionCreateIntent,
} from "@/components/payments/sss/contributions/sssContributionCreateIntent";
import type { ContributionProvider, ContributionReport } from "@/components/payments/contributions/types";
import { PAYMENTS_HOME_HREF, sssPaymentsListHref, withQuery } from "@/lib/payments";
import ContributionReportDialog from "@/components/payments/philhealth/philhealth-reports/dialogs/ContributionReportDialog";
import ContributionProviderReportDialog from "@/components/payments/sss/contributions/SssContributionReportDialog";
import { SssListPaymentDialog } from "@/components/payments/sss/reports/dialogs/ListPaymentDialog";
import { SssListReportEditDialog } from "@/components/payments/sss/reports/dialogs/ListReportEditDialog";
import { contributionReportAsReport, paymentFormForReport } from "@/components/payments/sss/reports/routines/listReportAdapter";
import type { PaymentFormState, Report } from "@/components/payments/sss/reports/shared/types";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";

export default function ContributionProviderContent({
  provider,
  initialEmployerId,
  onEmployerChange,
  allReportsMode = false,
}: {
  provider: ContributionProvider;
  initialEmployerId?: string;
  onEmployerChange?: (employerId: string) => void;
  allReportsMode?: boolean;
}) {
  const data = useContributionProviderData(provider, initialEmployerId, onEmployerChange);
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnsToSssPayments = searchParams.get("from") === "sss-payments";
  const createIntentEligible = allReportsMode && provider === "sss";
  const getCreateIntentSnapshot = useCallback(
    () => createIntentEligible && hasSssContributionCreateIntent(data.selectedEmployerId) ? "create" : "list",
    [createIntentEligible, data.selectedEmployerId],
  );
  const getCreateIntentServerSnapshot = useCallback(
    () => createIntentEligible ? "checking" : "list",
    [createIntentEligible],
  );
  const createIntentView = useSyncExternalStore(
    subscribeToSssContributionCreateIntent,
    getCreateIntentSnapshot,
    getCreateIntentServerSnapshot,
  );
  const [viewedReport, setViewedReport] = useState<ContributionReport | null>(null);
  const [paymentReport, setPaymentReport] = useState<ContributionReport | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>({ amountPaid: "", paymentType: "", payDate: "", sssBranch: "", transactionReference: "" });
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [editReportRow, setEditReportRow] = useState<ContributionReport | null>(null);
  const [editReport, setEditReport] = useState<Report | null>(null);
  useAutoDismissNotice(actionNotice, () => setActionNotice(""));
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [yearFilter, setYearFilter] = useState("all");
  const availableYears = useMemo(
    () => [...new Set(data.contributionReports.map((report) => report.applicableYear))].sort((a, b) => b - a),
    [data.contributionReports],
  );
  const filteredReports = useMemo(
    () => data.contributionReports.filter((report) => {
      const paid = provider === "philhealth"
        ? Boolean(report.payment)
        : provider === "sss" ? Number(report.amountPaid ?? 0) > 0 : Boolean(report.payDate);
      return (statusFilter === "all" || (statusFilter === "paid") === paid)
        && (yearFilter === "all" || report.applicableYear === Number(yearFilter));
    }),
    [data.contributionReports, provider, statusFilter, yearFilter],
  );
  const providerBreadcrumb = provider === "sss" ? "SSS" : provider === "pagibig" ? "PagIBIG" : "PhilHealth";
  const openSssReportAction = (action: "payment" | "edit" | "delete", report: ContributionReport) => {
    if (provider !== "sss") return;
    if (action === "payment") {
      setActionError("");
      setPaymentForm(paymentFormForReport(report));
      setPaymentReport(report);
      setEditReportRow(report);
      setEditReport(contributionReportAsReport(report));
      return;
    }
    if (action === "edit") {
      setActionError("");
      setEditReportRow(report);
      setEditReport(contributionReportAsReport(report));
      return;
    }
    const params = new URLSearchParams({
      employerId: data.selectedEmployerId,
      kind: "CONTRIBUTION",
      reportAction: action,
      reportId: String(report.id),
    });
    router.push(sssPaymentsListHref(data.selectedEmployerId, "CONTRIBUTION") +
      "&" + params.toString());
  };
  const finishDirectCreate = useCallback(
    () => {
      clearSssContributionCreateIntent(data.selectedEmployerId);
      // New on `/payments/sss` marks its origin so the form returns to that list, not this page.
      if (returnsToSssPayments && data.selectedEmployerId) {
        router.replace(sssPaymentsListHref(data.selectedEmployerId, "CONTRIBUTION"));
      }
    },
    [data.selectedEmployerId, returnsToSssPayments, router],
  );

  useEffect(() => {
    if (!createIntentEligible || data.employersLoading) return;
    if (!data.selectedEmployerId) {
      clearSssContributionCreateIntent();
      return;
    }
    if (hasSssContributionCreateIntent(data.selectedEmployerId)) {
      activateSssContributionCreateIntent(data.selectedEmployerId);
      return;
    }
    clearSssContributionCreateIntent();
  }, [createIntentEligible, data.employersLoading, data.selectedEmployerId]);

  if (createIntentView === "checking") {
    return <p role="status" className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">Loading Contribution / SSS...</p>;
  }
  if (createIntentEligible && createIntentView === "create") {
    return <SssReportsPage directCreateMode onDirectCreateExit={finishDirectCreate} />;
  }

  return (
    <>
      {allReportsMode && (
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
          <Link
            href={PAYMENTS_HOME_HREF}
            className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Payments
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <Link
            href={withQuery(PAYMENTS_HOME_HREF, { employerId: data.selectedEmployerId })}
            className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Employer
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <span aria-current="page" className="text-slate-900">{providerBreadcrumb}</span>
        </nav>
      )}
      {allReportsMode && data.employerDetails && (
        <header className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{data.employerDetails.name}</h1>
            <p className="mt-1 font-mono text-sm text-slate-800">{data.employerDetails.providerNumber || "—"}</p>
            <p className="mt-1 text-sm text-slate-600">{data.employerDetails.address || "—"}</p>
          </div>
        </header>
      )}
      {allReportsMode && !data.employerDetails && data.employersLoading && (
        <p role="status" className="mb-5 text-sm text-slate-600">Loading employer details...</p>
      )}
      <ContributionProviderPanel
        provider={provider}
        allReportsMode={allReportsMode}
        employers={data.employers}
        employersLoading={data.employersLoading}
        employerError={data.employerError}
        selectedEmployerId={data.selectedEmployerId}
        onEmployerChange={data.changeEmployer}
        reports={allReportsMode ? filteredReports : data.contributionReports}
        reportError={data.reportError}
        reportLoading={data.reportLoading}
        onViewReport={setViewedReport}
        canEditPayments={data.canEditPayments}
        onPayment={(report) => openSssReportAction("payment", report)}
        onEditReport={(report) => openSssReportAction("edit", report)}
        onDeleteReport={(report) => openSssReportAction("delete", report)}
        statusFilter={statusFilter}
        yearFilter={yearFilter}
        availableYears={availableYears}
        onStatusFilterChange={setStatusFilter}
        onYearFilterChange={setYearFilter}
      />
      {provider === "philhealth" && viewedReport && (
        <ContributionReportDialog report={viewedReport} onClose={() => setViewedReport(null)} />
      )}
      {provider !== "philhealth" && viewedReport && (
        <ContributionProviderReportDialog
          provider={provider}
          report={viewedReport}
          onClose={() => setViewedReport(null)}
          sssContributionEmployerId={allReportsMode && provider === "sss" ? data.selectedEmployerId : undefined}
        />
      )}
      {provider === "sss" && paymentReport && (
        <SssListPaymentDialog
          report={paymentReport}
          paymentForm={paymentForm}
          setPaymentForm={setPaymentForm}
          saving={false}
          error={actionError}
          refreshSssRecords={data.refreshReports}
          setError={setActionError}
          setNotice={setActionNotice}
          onSaved={() => { setActionNotice("Payment details saved."); setPaymentReport(null); }}
          onClose={() => { setActionError(""); setPaymentReport(null); }}
        />
      )}
      {provider === "sss" && editReportRow && (
        <SssListReportEditDialog
          row={editReportRow}
          report={editReport ?? undefined}
          refreshSssRecords={data.refreshReports}
          setNotice={setActionNotice}
          onSaved={() => { setActionNotice("The SSS report was updated."); setEditReportRow(null); setEditReport(null); }}
          onClose={() => { setEditReportRow(null); setEditReport(null); }}
        />
      )}
      {actionNotice && (
        <div role="status" className="fixed inset-x-4 bottom-5 z-[100] mx-auto max-w-lg rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-900 shadow-xl">
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice("")} className="ml-3 shrink-0 font-semibold text-emerald-800 underline underline-offset-2">Dismiss</button>
        </div>
      )}
    </>
  );
}
