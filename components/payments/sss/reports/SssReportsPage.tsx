"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent as ReactFormEvent } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import BackButton from "@/components/ui/BackButton";
import { useSssReportData, useSssDraftPersistence } from "@/components/payments/sss/reports/hooks/useSssReportData";
import { useSssLoanManagement } from "@/components/payments/sss/reports/hooks/useSssLoanManagement";
import { useSssReportForm } from "@/components/payments/sss/reports/hooks/useSssReportForm";
import { CompensationRangePicker } from "@/components/payments/sss/reports/shared/CompensationRangePicker";
import { ReportDeleteDialog, ContributionTableDialog } from "@/components/payments/sss/reports/dialogs/ReportDialogs";
import { LoanReportDialog, LoanListDialog, LoanFormModal, LoanDeleteDialog } from "@/components/payments/sss/reports/dialogs/LoanDialogs";
import { EmployeeEntryPicker } from "@/components/payments/sss/reports/shared/EmployeeEntryPicker";
import { dateOnly } from "@/components/payments/sss/reports/shared/format";
import { ReportPreview } from "@/components/payments/sss/reports/tables/ReportsTables";
import type { PaymentFormState, Report, SssLoan, SssReportDraft } from "@/components/payments/sss/reports/shared/types";
// Components
import { ReportsPanelHeading } from "@/components/payments/sss/reports/page/ReportsPanelHeading";
import { ReportsToolbar } from "@/components/payments/sss/reports/page/ReportsToolbar";
import { AnnualReportsTable } from "@/components/payments/sss/reports/tables/AnnualReportsTable";
import { CreateReportModal } from "@/components/payments/sss/reports/dialogs/CreateReportModal";
import { CreateReportDialogFooter } from "@/components/payments/sss/reports/dialogs/CreateReportDialogFooter";
import { ReportFields } from "@/components/payments/sss/reports/dialogs/ReportFields";
import { EmployeeEntriesSection } from "@/components/payments/sss/reports/dialogs/EmployeeEntriesSection";
import { ViewReportModal } from "@/components/payments/sss/reports/dialogs/ViewReportModal";
import { PaymentDialogWrapper } from "@/components/payments/sss/reports/dialogs/PaymentDialog";
// Hooks
import { useReportDebouncedAutoSave } from "@/components/payments/sss/reports/hooks/useReportDebouncedAutoSave";
import { usePopoverMenu } from "@/components/payments/sss/reports/hooks/usePopoverMenu";
// Routines
import { filterLoanRecords, filterActiveLoanReportLoans } from "@/components/payments/sss/reports/routines/loanFilters";
import { handleLoanMenuAction } from "@/components/payments/sss/reports/routines/loanMenuAction";
import { deleteReport as deleteReportRoutine, claimReportDraft, deleteReportDraft as deleteReportDraftRoutine, resumeReportDraft as resumeReportDraftRoutine, saveReportRequest, savePaymentRequest } from "@/components/payments/sss/reports/routines/reportCrud";
import { draftHasContent, validateDraftFields } from "@/components/payments/sss/reports/routines/draftGuard";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";
import { PAYMENTS_HOME_HREF, sssPaymentsListHref, withQuery } from "@/lib/payments";

export default function SssReportsPage({
  directCreateMode = false,
  loanCreateMode = false,
  onDirectCreateExit,
}: {
  directCreateMode?: boolean;
  loanCreateMode?: boolean;
  onDirectCreateExit?: () => void;
}) {
  return <Suspense fallback={<main className={`flex-1 ${directCreateMode ? "p-0" : "bg-slate-50 p-4 sm:p-6"}`} />}><SssReportsContent directCreateMode={directCreateMode} loanCreateMode={loanCreateMode} onDirectCreateExit={onDirectCreateExit} /></Suspense>;
}

function SssReportsContent({
  directCreateMode,
  loanCreateMode,
  onDirectCreateExit,
}: {
  directCreateMode: boolean;
  loanCreateMode: boolean;
  onDirectCreateExit?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const employerIdParam = searchParams.get("employerId");
  const employerIdValue = Number(employerIdParam);
  const selectedEmployerId = Number.isSafeInteger(employerIdValue) && employerIdValue > 0 ? String(employerIdValue) : "";
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const kind: "CONTRIBUTION" | "LOAN" = loanCreateMode || searchParams.get("kind") === "LOAN" ? "LOAN" : "CONTRIBUTION";
  const reportAction = searchParams.get("reportAction");
  const reportActionId = Number(searchParams.get("reportId"));
  const [createIntentActive, setCreateIntentActive] = useState(directCreateMode || (kind === "CONTRIBUTION" && reportAction === "create"));
  const isActionPage = createIntentActive && (kind === "CONTRIBUTION" || loanCreateMode);
  const handledActionRef = useRef("");
  const handledRouteActionRef = useRef("");
  const handledDirectCreateRef = useRef("");
  const [deferredRouteAction, setDeferredRouteAction] = useState<{ action: "payment" | "edit" | "delete"; report: Report } | null>(null);

  const data = useSssReportData({ kind, selectedEmployerId, currentYear });
  const {
    employers, reports, setReports, canEditPayments, visibleReportDrafts, removeDraft,
    loading, error, setError, notice, setNotice, yearFilter, setYearFilter, search, setSearch,
    refreshingRecords, refreshSssRecords, reloadReports, resetFiltersAndRefresh, years, annualReports,
  } = data;
  useAutoDismissNotice(notice, () => setNotice(""));

  const loans = useSssLoanManagement({ selectedEmployerId, currentMonth, currentYear });
  const form = useSssReportForm({
    kind, selectedEmployerId, currentMonth, currentYear,
    defaultToPreviousMonth: directCreateMode && kind === "CONTRIBUTION",
    reports, employers,
    setError, setNotice: setNotice,
  });
  const {
    createOpen, setCreateOpen, editReport, preview, setPreview,
    pickerOpen, setPickerOpen, selectedEmployeeId,
    employeeDropdownOpen, setEmployeeDropdownOpen, selectedLoanIds, setSelectedLoanIds,
    loanEntrySearch, setLoanEntrySearch, selectedMsc, setSelectedMsc,
    employeeSssSearch, setEmployeeSssSearch, loadingEmployerEmployees, loadingPreviousEntries,
    rangePickerTarget, setRangePickerTarget,
    draft, setDraft, entries, setEntries,
    selectedEmployer, chosenEmployeeIds, filteredContributionEmployees, availableLoanEntries,
    existingLoanReportMonths, existingContributionReportMonths, employeeTotal, calculatedTotal, amountDue,
    hasLegacyLoanEntries, hasUnconfiguredEntries, isTally,
    selectedContributionEmployee, compensationEmployeeName,
    resetReportDraft, openCreate, openDraft, addSelectedEmployee, selectEmployeeForContribution,
    openEmployeePicker, addAllEmployees, addPreviousEntries,
    updateLoanEntry, removeEntry, selectContributionRange, openReportEdit,
  } = form;

  const drafts = useSssDraftPersistence({ kind, draft, entries });
  const { draftId, draftIdRef, draftSaveQueueRef, draftSaveStatus, setDraftSaveStatus, persistReportDraft, resetDraftId, setDraftIdDirect } = drafts;
  const finishDirectCreate = () => {
    if (!selectedEmployerId) return;
    const destination = loanCreateMode
      ? sssPaymentsListHref(selectedEmployerId, "LOAN")
      : sssPaymentsListHref(selectedEmployerId, "CONTRIBUTION");
    router.replace(destination);
  };
  const applicableMonth = Number(draft.month);
  const isApplicablePeriodAvailable = editReport !== null
    || (Number.isInteger(applicableMonth) && applicableMonth >= 1 && applicableMonth <= 12
      && !(kind === "LOAN"
        ? existingLoanReportMonths.has(applicableMonth)
        : existingContributionReportMonths.has(applicableMonth)));

  const draftIdParam = Number(searchParams.get("draftId"));
  const draftToOpenId = searchParams.has("draftId") && Number.isSafeInteger(draftIdParam) && draftIdParam > 0 ? draftIdParam : null;
  const [viewReport, setViewReport] = useState<Report | null>(null);
  const [deleteReportTarget, setDeleteReportTarget] = useState<Report | null>(null);
  const [deleteReportSaving, setDeleteReportSaving] = useState(false);
  const [paymentReport, setPaymentReport] = useState<Report | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentFormState>({ amountPaid: "", paymentType: "", payDate: "", sssBranch: "", transactionReference: "" });
  const [saving, setSaving] = useState(false);
  const [draftMenuOpen, setDraftMenuOpen] = useState(false);
  const [resumeFailed, setResumeFailed] = useState(false);
  // A draft deep link opened this editor, so leaving it must not fall back to the hosting page's list.
  const leaveAfterDraft = Boolean(onDirectCreateExit) || loanCreateMode || draftToOpenId !== null;
  const currentEmployer = employers.find((employer) => String(employer.id) === selectedEmployerId) ?? null;

  const loanMenu = usePopoverMenu();
  const reportMenu = usePopoverMenu();

  useReportDebouncedAutoSave({ createOpen, editReport: Boolean(editReport), saving, draft, entries, persistReportDraft, draftSaveQueueRef, setDraftSaveStatus, setError });

  const filteredLoanRecords = filterLoanRecords(loans.loanRecords, {
    selectedEmployerId,
    loanListSearch: loans.loanListSearch,
    loanAccountFilter: loans.loanAccountFilter,
    loanListStatus: loans.loanListStatus,
  });

  const filteredActiveLoanReportLoans = filterActiveLoanReportLoans({
    activeLoanReport: loans.activeLoanReport,
    activeLoanReportFilter: loans.activeLoanReportFilter,
    applicableYear: currentYear,
    applicableMonth: currentMonth,
  });

  const onLoanMenuAction = (loan: SssLoan, action: "menu" | "view" | "update" | "delete") => handleLoanMenuAction(loan, action, loanMenu.openId, loanMenu.setOpenId, loans);
  const onLoanSubmit = (event: ReactFormEvent<HTMLFormElement>) => void loans.saveSssLoan(event, setNotice);
  const onLoanEditSubmit = (event: ReactFormEvent<HTMLFormElement>) => void loans.saveLoanEdit(event, setNotice);
  const onLoanViewEditSubmit = (event: ReactFormEvent<HTMLFormElement>) => void loans.saveLoanViewEdit(event, setNotice);
  const onLoanDeleteConfirm = () => void loans.deleteLoan(setNotice);



  const onDeleteReportConfirm = async () => {
    if (!deleteReportTarget) return;
    setDeleteReportSaving(true);
    try {
      await deleteReportRoutine(deleteReportTarget, {
        setReports, setViewReport, dismissDeleteTarget: () => setDeleteReportTarget(null),
        refreshSssRecords, setError, setNotice,
      });
    } finally {
      setDeleteReportSaving(false);
    }
  };

  const resumeReportDraft = async (savedDraft: SssReportDraft) => {
    setSaving(true);
    const resumed = await resumeReportDraftRoutine(savedDraft, {
      pathname, search: searchParams.toString(),
      routerReplace: (href) => router.replace(href, { scroll: false }),
      removeDraft, resetDraftId, setDraftIdDirect,
      setDraft, setEntries, setPreview, setPickerOpen, setCreateOpen,
      setError, setNotice: () => {},
    });
    setDraftMenuOpen(false);
    setSaving(false);
    if (!resumed) return;
  };

  const closeCreate = async () => {
    if (saving) return;
    if (editReport) {
      setCreateOpen(false);
      resetReportDraft();
      resetDraftId();
      return;
    }
    let exitDirectCreate = false;
    setSaving(true);
    try {
      await draftSaveQueueRef.current;
      const shouldPersist = draftHasContent({ draftId, draft, entries, currentMonth, currentYear }) && Boolean(draft.prn.trim());
      if (shouldPersist) await persistReportDraft(true);
      setCreateOpen(false);
      if (isActionPage) {
        if (leaveAfterDraft) exitDirectCreate = true;
        else setCreateIntentActive(false);
      }
      resetReportDraft();
      resetDraftId();
      if (shouldPersist) await refreshSssRecords();
    } catch (closeError) {
      setError(closeError instanceof Error ? closeError.message : "Unable to return the draft to Saved Drafts");
    } finally {
      setSaving(false);
    }
    if (exitDirectCreate) finishDirectCreate();
  };

  const saveReportDraft = async () => {
    let exitDirectCreate = false;
    setSaving(true);
    setError("");
    try {
      const validationError = validateDraftFields(draft);
      if (validationError) {
        setError(validationError);
        return;
      }
      await draftSaveQueueRef.current;
      await persistReportDraft(true);
      await refreshSssRecords();
      setCreateOpen(false);
      resetReportDraft();
      resetDraftId();
      setNotice("Draft saved. It now shows as a Draft row in the SSS payments list.");
      if (isActionPage) {
        setCreateIntentActive(false);
        if (leaveAfterDraft) exitDirectCreate = true;
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save SSS report draft");
    } finally {
      setSaving(false);
    }
    if (exitDirectCreate) finishDirectCreate();
  };

  const deleteCurrentDraft = async () => {
    if (draftId === null) return;
    let exitDirectCreate = false;
    setSaving(true);
    setError("");
    try {
      const deleted = await deleteReportDraftRoutine({ id: draftId }, {
        removeDraft,
        refreshSssRecords,
        setError,
        setNotice,
      });
      if (!deleted) return;
      setCreateOpen(false);
      resetReportDraft();
      resetDraftId();
      setCreateIntentActive(false);
      exitDirectCreate = true;
    } finally {
      setSaving(false);
    }
    if (exitDirectCreate) finishDirectCreate();
  };

  const deleteReportDraft = async (savedDraft: SssReportDraft) => {
    await deleteReportDraftRoutine(savedDraft, { removeDraft, refreshSssRecords, setError, setNotice });
  };

  const saveReport = async () => {
    if (!selectedEmployer) return;
    if (!editReport && !isApplicablePeriodAvailable) {
      const occupiedMonthCount = kind === "LOAN" ? existingLoanReportMonths.size : existingContributionReportMonths.size;
      setError(occupiedMonthCount === 12
        ? "No months are available for this employer and year. Choose another year or edit an existing report."
        : "Select an available Applicable Month before generating the report.");
      setPreview(false);
      return;
    }
    if (!isTally) return;
    const employer = selectedEmployer;
    if (!editReport && kind === "LOAN") {
      const applicableMonth = Number(draft.month);
      const applicableYear = Number(draft.year);
      const duplicate = reports.some((report) =>
        report.kind === "LOAN"
        && report.employerId === employer.id
        && report.applicableMonth === applicableMonth
        && report.applicableYear === applicableYear);
      if (duplicate) {
        setError(`A Loan report for ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][applicableMonth - 1]} ${applicableYear} already exists for ${employer.name}. Select another Applicable Month or edit the existing report.`);
        setPreview(false);
        return;
      }
    }
    if (!window.confirm(`${editReport ? "Update" : "Save"} this ${kind.toLocaleLowerCase()} report for ${employer.name}?`)) return;
    let exitDirectCreate = false;
    setSaving(true);
    setError("");
    try {
      let reportDraftId = draftIdRef.current;
      if (!editReport) {
        await draftSaveQueueRef.current;
        reportDraftId = draftIdRef.current;
        if (reportDraftId === null && draft.prn.trim()) {
          const savedDraft = await persistReportDraft(false);
          reportDraftId = savedDraft.id;
        }
      }
      const succeeded = await saveReportRequest({
        editReport, kind, employer,
        prn: draft.prn,
        applicableMonth: Number(draft.month),
        applicableYear: Number(draft.year),
        amountDue: String(amountDue),
        entries, draftId: reportDraftId, prnTrimmed: Boolean(draft.prn.trim()),
      }, { refreshSssRecords, setError, setNotice });
      if (succeeded) {
        setCreateOpen(false);
        resetReportDraft();
        resetDraftId();
        // A resumed Payments draft always returns to its own kind's list, whichever page hosted the editor.
      if (isActionPage && !editReport) {
          setCreateIntentActive(false);
          if (leaveAfterDraft) exitDirectCreate = true;
          else router.push(sssPaymentsListHref(String(employer.id), kind));
        }
      }
    } finally {
      setSaving(false);
    }
    if (exitDirectCreate) finishDirectCreate();
  };

  // Resumed draft hydration waits for the draft list, so the claim settles before the editor autosaves.
  useEffect(() => {
    if (!isDirectCreatePage || draftToOpenId === null || !selectedEmployerId || createOpen) return;
    const claimed = visibleReportDrafts.find((savedDraft) => savedDraft.id === draftToOpenId);
    if (!claimed) return;
    setDraftIdDirect(claimed.id);
    openDraft(claimed);
  });

  const openPaymentForm = useCallback((report: Report) => {
    setPaymentReport(report);
    setPaymentForm({
      amountPaid: report.amountPaid ?? report.amountDue,
      paymentType: report.paymentType ?? "",
      payDate: dateOnly(report.payDate) === "â€”" ? "" : dateOnly(report.payDate),
      sssBranch: report.sssBranch ?? "",
      transactionReference: report.transactionReference ?? "",
    });
  }, [setPaymentForm, setPaymentReport]);

  const savePayment = async (event: ReactFormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paymentReport) return;
    setSaving(true);
    try {
      const updated = await savePaymentRequest(paymentReport, paymentForm, { refreshSssRecords, setError, setNotice });
      if (updated) {
        setViewReport(updated);
        setPaymentReport(null);
      }
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (directCreateMode) {
      if (!selectedEmployerId || loading) return;
      // A Payments-list draft reopens here (`?draftId=`) so its Saved Drafts link lands on an editable form.
      if (draftToOpenId !== null) {
        const actionKey = `draft-create:${draftToOpenId}`;
        if (handledActionRef.current === actionKey) return;
        handledActionRef.current = actionKey;
        void claimReportDraft({ id: draftToOpenId })
          .then((claimedDraft) => {
            if (!claimedDraft) throw new Error("SSS report draft not found");
            // The route decides the report type; a mismatched draft would otherwise save into the wrong database.
            if (claimedDraft.kind !== kind) {
              throw new Error(`This is a ${claimedDraft.kind === "LOAN" ? "Loan" : "Contribution"} draft. Open it from the SSS Payments ${claimedDraft.kind === "LOAN" ? "Loan" : "Contribution"} tab.`);
            }
            setDraftIdDirect(claimedDraft.id);
            openDraft(claimedDraft);
          })
          .catch((resumeError: unknown) => {
            setError(resumeError instanceof Error ? resumeError.message : "Unable to open this SSS report draft");
            setResumeFailed(true);
          });
        return;
      }
      const directCreateKey = `${selectedEmployerId}:${kind}`;
      if (handledDirectCreateRef.current === directCreateKey) return;
      handledDirectCreateRef.current = directCreateKey;
      // Refreshing reports (including Add Prev) must not reopen and reset the active form.
      openCreate();
      return;
    }
    if (!reportAction || !selectedEmployerId || loading) return;
    const isKnownAction = reportAction === "create" || reportAction === "payment" || reportAction === "edit" || reportAction === "delete";
    if (!isKnownAction) return;
    if (reportAction !== "create" && (!Number.isSafeInteger(reportActionId) || reportActionId <= 0)) return;
    if (reportAction !== "create" && !reports.some((item) => item.id === reportActionId && item.kind === kind)) return;
    const actionKey = `${reportAction}:${reportActionId}:${selectedEmployerId}`;
    const routeActionKey = `${actionKey}:${searchParams.toString()}`;
    if (handledActionRef.current === actionKey && (reportAction === "create" || handledRouteActionRef.current === routeActionKey)) return;
    if (reportAction !== "create" && handledRouteActionRef.current === routeActionKey) return;
    if (reportAction === "create" && handledActionRef.current === actionKey) return;
    handledActionRef.current = actionKey;

    if (reportAction === "create") {
      handledActionRef.current = actionKey;
      openCreate();
    } else {
      const report = reports.find((item) => item.id === reportActionId && item.kind === kind);
      if (report && (reportAction === "payment" || canEditPayments)) {
        handledRouteActionRef.current = routeActionKey;
        window.setTimeout(() => setDeferredRouteAction({ action: reportAction, report }), 0);
      }
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("reportAction");
    params.delete("reportId");
    const query = params.toString();
    if (reportAction === "create" || reportAction === "edit" || reportAction === "delete" || (reportAction === "payment" && (canEditPayments || !reports.find((item) => item.id === reportActionId)?.amountPaid))) {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }, [canEditPayments, directCreateMode, draftToOpenId, kind, loading, openCreate, openDraft, pathname, reportAction, reportActionId, reports, router, searchParams, selectedEmployerId, setDraftIdDirect, setError]);

  useEffect(() => {
    if (!deferredRouteAction) return;
    const timeout = window.setTimeout(() => {
      if (deferredRouteAction.action === "payment") openPaymentForm(deferredRouteAction.report);
      else if (deferredRouteAction.action === "edit") { openReportEdit(deferredRouteAction.report); resetDraftId(); }
      else setDeleteReportTarget(deferredRouteAction.report);
      setDeferredRouteAction(null);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [deferredRouteAction, openPaymentForm, openReportEdit, resetDraftId]);

  const addSelected = (loanKeys?: string[]) => addSelectedEmployee(loans.reportableLoanAccounts, loanKeys);
  const handleOpenEmployeePicker = () => void openEmployeePicker(loans.loadReportableLoanAccounts);
  const handleAddAll = () => void addAllEmployees((period) => loans.loadOutstandingLoans({ employerId: selectedEmployer!.id, reportPeriod: period, forLoanEntry: true, forReportEntry: true }));
  const handleAddPrevious = () => void addPreviousEntries(
    (period) => loans.loadOutstandingLoans({ employerId: selectedEmployer!.id, reportPeriod: period, forLoanEntry: true, forReportEntry: true }),
    reloadReports,
  );

  const PageContainer = directCreateMode ? "div" : "main";
  const isDirectCreatePage = directCreateMode && isActionPage;
  useEffect(() => {
    if (isDirectCreatePage && draftSaveStatus === "saved") {
      setNotice("Draft saved automatically.");
    }
  }, [draftSaveStatus, isDirectCreatePage, setNotice]);
  const reportKindLabel = kind === "CONTRIBUTION" ? "Contribution" : "Loan";
  const pageTitle = isActionPage
    ? isDirectCreatePage && preview ? "Review SSS Report" : `Generate ${reportKindLabel} Report`
    : "SSS Reports";
  const pageSubtitle = isActionPage
    ? isDirectCreatePage && preview ? "Check the totals and employer details before saving." : "Build the report first. Payment details are recorded after payment."
    : "Monitor SSS employer contributions and loan payments.";
  const createReportFooter = (
    <CreateReportDialogFooter
      kind={kind}
      editReport={editReport}
      preview={preview}
      saving={saving}
      isTally={isTally && isApplicablePeriodAvailable}
      draftId={draftId}
      prnTrimmed={Boolean(draft.prn.trim())}
      onOpenContributionTable={() => loans.setContributionTableOpen(true)}
      onClose={() => void closeCreate()}
      onSaveDraft={() => void saveReportDraft()}
      onBackToEdit={() => setPreview(false)}
      onSaveReport={() => void saveReport()}
      onStartPreview={() => setPreview(true)}
      showContributionTableLink={!isDirectCreatePage}
      showReportGenerationButton={!isDirectCreatePage}
      showDraftSaveButton={!isDirectCreatePage}
      directSaveLabel={isDirectCreatePage ? (draftToOpenId === null ? "Save" : "Update") : undefined}
      draftSaveStatus={isDirectCreatePage ? draftSaveStatus : undefined}
      showDeleteDraftButton={isDirectCreatePage && draftId !== null}
      onDeleteDraft={() => void deleteCurrentDraft()}
    />
  );
  const createReportContent = (
    <>
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {draftSaveStatus !== "idle" && !(isDirectCreatePage && kind === "LOAN") && <p role="status" className="text-right text-xs font-medium text-slate-700">{draftSaveStatus === "saving" ? "Saving draft..." : "Draft saved automatically."}</p>}
      {!preview ? <>
        <ReportFields
          kind={kind}
          editReport={editReport}
          employers={employers}
          draft={draft}
          setDraft={setDraft}
          existingLoanReportMonths={existingLoanReportMonths}
          existingContributionReportMonths={existingContributionReportMonths}
          currentYear={currentYear}
          employer={isDirectCreatePage ? selectedEmployer : undefined}
          clearError={() => setError("")}
          clearEntries={() => setEntries([])}
        />
        <EmployeeEntriesSection
          kind={kind}
          draft={draft}
          entries={entries}
          employeeTotal={employeeTotal}
          calculatedTotal={calculatedTotal}
          amountDue={String(amountDue)}
          isTally={isTally}
          hasUnconfiguredEntries={hasUnconfiguredEntries}
          hasLegacyLoanEntries={hasLegacyLoanEntries}
          loadingEmployerEmployees={loadingEmployerEmployees}
          loadingPreviousEntries={loadingPreviousEntries}
          hasEmployer={Boolean(selectedEmployer)}
          setRangePickerTarget={setRangePickerTarget}
          updateLoanEntry={updateLoanEntry}
          removeEntry={removeEntry}
          onAddPrevious={handleAddPrevious}
          onAddAll={handleAddAll}
          onOpenEmployeePicker={handleOpenEmployeePicker}
          onOpenContributionTable={() => loans.setContributionTableOpen(true)}
        />
      </> : <ReportPreview kind={kind} employer={selectedEmployer} draft={draft} entries={entries} year={Number(draft.year)} />}
    </>
  );

  if (!selectedEmployerId) {
    return (
      <PageContainer className="benefit-report-page min-h-[calc(100dvh-8rem)] overflow-x-clip p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="SSS Reports"
          subtitle="Monitor SSS employer contributions and loan payments."
          leadingContent={directCreateMode ? undefined : <BackButton fallbackHref="/payments" label="Back to Payments" />}
        />
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Select an employer</h2>
          <p className="mt-1 text-sm text-slate-600">Choose an employer from the Payments page before opening SSS reports.</p>
          <Link href="/payments" className="mt-4 inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800">Choose employer</Link>
        </section>
      </PageContainer>
    );
  }

  return (
    <PageContainer className={`min-h-[calc(100dvh-8rem)] overflow-x-clip ${isDirectCreatePage ? "p-0" : "p-4 sm:p-6 lg:p-8"} ${isDirectCreatePage ? "" : "benefit-report-page"}`}>
      {isDirectCreatePage && (
        <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
          <Link
            href={PAYMENTS_HOME_HREF}
            className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Payments
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <Link
            href={withQuery(PAYMENTS_HOME_HREF, { employerId: selectedEmployerId })}
            className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Employer
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <Link
            href={sssPaymentsListHref(selectedEmployerId, kind)}
            className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            SSS
          </Link>
          <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
          <span aria-current="page" className="text-slate-900">{draftToOpenId !== null ? "Draft" : "New"}</span>
        </nav>
      )}
      {isDirectCreatePage ? (
        <header className="page-header-surface mb-4 border-b border-slate-200 pb-4">
          <h1 className="benefit-report-title">{pageTitle}</h1>
          <p className="mt-1 text-xs text-slate-700">{pageSubtitle}</p>
        </header>
      ) : (
        <PageHeader
          title={pageTitle}
          subtitle={pageSubtitle}
          leadingContent={directCreateMode ? undefined : <BackButton fallbackHref={`/payments?employerId=${encodeURIComponent(selectedEmployerId)}`} label="Back to Payments" />}
        />
      )}
      {!isDirectCreatePage && <div className="mx-auto w-full max-w-none space-y-3">
        {error && !isDirectCreatePage && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        <section className="benefit-report-panel flex h-[calc(100dvh-15rem)] flex-col">
          {!isActionPage && <ReportsPanelHeading
            kind={kind}
            employerName={currentEmployer?.name ?? null}
            employerSss={currentEmployer?.sss ?? null}
            visibleReportDrafts={visibleReportDrafts}
            draftMenuOpen={draftMenuOpen}
            setDraftMenuOpen={setDraftMenuOpen}
            employers={employers}
            saving={saving}
            onResumeDraft={(savedDraft) => void resumeReportDraft(savedDraft)}
            onDeleteDraft={(savedDraft) => void deleteReportDraft(savedDraft)}
            onOpenContributionTable={() => loans.setContributionTableOpen(true)}
            onOpenLoans={() => loans.openLoans(Boolean(currentEmployer))}
          />}
          {!isActionPage && <ReportsToolbar
            search={search}
            setSearch={setSearch}
            years={years}
            yearFilter={yearFilter}
            setYearFilter={setYearFilter}
            refreshingRecords={refreshingRecords}
            onResetFilters={() => void resetFiltersAndRefresh()}
            onCreate={openCreate}
            createLabel={kind === "CONTRIBUTION" ? "Generate Contribution Report" : "+ Add"}
          />}
          {!isActionPage && <AnnualReportsTable
            annualReports={annualReports}
            yearFilter={yearFilter}
            currentYear={currentYear}
            loading={loading}
            canEditPayments={canEditPayments}
            onViewReport={setViewReport}
            onAddPayment={openPaymentForm}
            onEditReport={(report) => { openReportEdit(report); resetDraftId(); }}
            onDeleteReport={setDeleteReportTarget}
            reportMenu={reportMenu}
          />}
        </section>
      </div>}

      {isDirectCreatePage && (
        <section aria-label={`Generate ${reportKindLabel} Report form`} className="flex min-w-0 flex-col">
          {createOpen
            ? <>
                <div className="min-w-0 space-y-4 pb-4">{createReportContent}</div>
                {createReportFooter}
              </>
            : <p role="status" className="pb-4 text-sm text-slate-700">{draftToOpenId !== null && !resumeFailed ? "Opening saved draft..." : `Loading ${reportKindLabel.toLocaleLowerCase()} report form...`}</p>}
        </section>
      )}

      {createOpen && !isDirectCreatePage && <CreateReportModal kind={kind} editReport={editReport} preview={preview} onClose={() => void closeCreate()} footer={createReportFooter}>
        {createReportContent}
      </CreateReportModal>}

      {pickerOpen && <EmployeeEntryPicker
        kind={kind}
        onClose={() => setPickerOpen(false)}
        employeeSssSearch={employeeSssSearch}
        setEmployeeSssSearch={setEmployeeSssSearch}
        loanEntrySearch={loanEntrySearch}
        setLoanEntrySearch={setLoanEntrySearch}
        filteredContributionEmployees={filteredContributionEmployees}
        chosenEmployeeIds={chosenEmployeeIds}
        selectedEmployeeId={selectedEmployeeId}
        selectEmployeeForContribution={selectEmployeeForContribution}
        selectedContributionEmployee={selectedContributionEmployee}
        employeeDropdownOpen={employeeDropdownOpen}
        setEmployeeDropdownOpen={setEmployeeDropdownOpen}
        loadingEmployerEmployees={loadingEmployerEmployees}
        selectedMsc={selectedMsc}
        setSelectedMsc={setSelectedMsc}
        setRangePickerTarget={setRangePickerTarget}
        availableLoanEntries={availableLoanEntries(loans.reportableLoanAccounts)}
        loadingLoans={loans.loadingLoans}
        selectedLoanIds={selectedLoanIds}
        setSelectedLoanIds={setSelectedLoanIds}
        addSelected={addSelected}
      />}

      {rangePickerTarget !== null && <CompensationRangePicker employeeName={compensationEmployeeName} onClose={() => setRangePickerTarget(null)} onSelect={selectContributionRange} year={Number(draft.year)} />}

      {loans.contributionTableOpen && <ContributionTableDialog onClose={() => loans.setContributionTableOpen(false)} year={Number(draft.year)} />}

      {loans.activeLoanReport && <LoanReportDialog
        activeLoanReport={loans.activeLoanReport}
        filteredLoans={filteredActiveLoanReportLoans}
        activeLoanReportFilter={loans.activeLoanReportFilter}
        setActiveLoanReportFilter={loans.setActiveLoanReportFilter}
        currentMonth={currentMonth}
        currentYear={currentYear}
        onClose={() => { loans.setActiveLoanReport(null); loans.setLoansOpen(true); }}
      />}

      {loans.loansOpen && <LoanListDialog
        loans={filteredLoanRecords}
        loanListSearch={loans.loanListSearch}
        setLoanListSearch={loans.setLoanListSearch}
        loanAccountFilter={loans.loanAccountFilter}
        setLoanAccountFilter={loans.setLoanAccountFilter}
        loanListStatus={loans.loanListStatus}
        setLoanListStatus={loans.setLoanListStatus}
        loanListError={loans.loanListError}
        loadingLoans={loans.loadingLoans}
        canManageLoans={loans.canManageLoans}
        kind={kind}
        loadingActiveLoanReport={loans.loadingActiveLoanReport}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        openActiveLoanReport={() => void loans.openActiveLoanReport(currentEmployer?.name || "")}
        openSssLoanForm={() => void loans.openSssLoanForm()}
        onLoanMenuAction={onLoanMenuAction}
        onClose={() => loans.setLoansOpen(false)}
        loanMenuOpenId={loanMenu.openId}
        loanMenuRef={loanMenu.ref}
      />}

      {loans.loanViewTarget && <LoanFormModal
        mode="view"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanViewEditError}
        loanFormSaving={loans.loanViewEditSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanViewEditSubmit}
        onClose={() => { if (!loans.loanViewEditSaving) { loans.setLoanViewTarget(null); loans.setLoanViewEditMode(false); } }}
        selectedLoanEmployee={loans.loanEmployees.find((employee) => String(employee.id) === loans.loanForm.employeeId) ?? null}
      />}

      {loans.loanEditTarget && <LoanFormModal
        mode="edit"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanEditError}
        loanFormSaving={loans.loanEditSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanEditSubmit}
        onClose={() => { if (!loans.loanEditSaving) { loans.setLoanEditTarget(null); loans.setLoansOpen(true); } }}
        selectedLoanEmployee={null}
      />}

      {loans.loanEntryOpen && <LoanFormModal
        mode="create"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanFormError}
        loanFormSaving={loans.loanFormSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanSubmit}
        onClose={() => { loans.setLoanEntryOpen(false); loans.setLoansOpen(true); }}
        selectedLoanEmployee={loans.loanEmployees.find((employee) => String(employee.id) === loans.loanForm.employeeId) ?? null}
      />}

      <LoanDeleteDialog
        target={loans.loanDeleteTarget}
        saving={loans.loanDeleteSaving}
        error={loans.loanListError}
        onCancel={() => { if (!loans.loanDeleteSaving) loans.setLoanDeleteTarget(null); }}
        onConfirm={onLoanDeleteConfirm}
      />

      <ReportDeleteDialog
        target={deleteReportTarget}
        saving={deleteReportSaving}
        error={error}
        onCancel={() => { if (!deleteReportSaving) setDeleteReportTarget(null); }}
        onConfirm={() => void onDeleteReportConfirm()}
      />

      {viewReport && <ViewReportModal report={viewReport} onClose={() => setViewReport(null)} />}

      {paymentReport && <PaymentDialogWrapper
        report={paymentReport}
        paymentForm={paymentForm}
        setPaymentForm={setPaymentForm}
        saving={saving}
        error={error}
        onSubmit={(event) => void savePayment(event)}
        onClose={() => setPaymentReport(null)}
      />}

      {notice && <div className="benefit-report-notice benefit-report-notice-success fixed inset-x-4 bottom-5 z-[100] mx-auto max-w-lg bg-white font-medium shadow-xl" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss confirmation" className="shrink-0 font-semibold text-emerald-800 underline underline-offset-2">Dismiss</button></div>}
    </PageContainer>
  );
}
