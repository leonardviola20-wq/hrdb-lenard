"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "../shared/Modal";
import { ReportPreview } from "../tables/ReportsTables";
import { EmployeeEntriesSection } from "./EmployeeEntriesSection";
import { EmployeeEntryPicker } from "../shared/EmployeeEntryPicker";
import { CompensationRangePicker } from "../shared/CompensationRangePicker";
import { ContributionTableDialog } from "./ReportDialogs";
import { ReportFields } from "./ReportFields";
import { useSssReportForm } from "../hooks/useSssReportForm";
import { useSssLoanManagement } from "../hooks/useSssLoanManagement";
import { saveReportRequest } from "../routines/reportCrud";
import { contributionReportAsReport } from "../routines/listReportAdapter";
import { formatMoney } from "../shared/format";
import type { Employer, Report } from "../shared/types";
import type { ContributionReport } from "@/components/payments/contributions/types";

/** Component: edit a saved SSS contribution report (details + employee breakdown) from the list. */
export function SssListReportEditDialog({
  row,
  report,
  refreshSssRecords,
  setNotice,
  onSaved,
  onClose,
}: {
  row?: ContributionReport;
  report?: Report;
  refreshSssRecords: () => Promise<void>;
  setNotice: (message: string) => void;
  onSaved?: () => void;
  onClose: () => void;
}) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [contributionTableOpen, setContributionTableOpen] = useState(false);
  const [initialReport] = useState<Report | null>(() => report ?? (row ? contributionReportAsReport(row) : null));
  const kind = initialReport?.kind ?? "CONTRIBUTION";
  const openedRef = useRef(false);
  const employer = useMemo<Employer | null>(() => initialReport ? {
    id: initialReport.employerId,
    name: initialReport.employerName,
    shortAddress: null,
    longAddress: initialReport.employerAddress,
    sss: initialReport.employerSssNumber,
    employees: [],
  } : null, [initialReport]);

  const form = useSssReportForm({
    kind,
    selectedEmployerId: employer ? String(employer.id) : "",
    currentMonth,
    currentYear,
    reports: [],
    employers: employer ? [employer] : [],
    setError,
    setNotice,
  });
  const loans = useSssLoanManagement({
    selectedEmployerId: employer ? String(employer.id) : "",
    currentMonth,
    currentYear,
  });
  const { loadOutstandingLoans: loadLoanRecords, loadReportableLoanAccounts } = loans;
  const {
    editReport, pickerOpen, setPickerOpen, selectedEmployeeId, employeeDropdownOpen, setEmployeeDropdownOpen,
    selectedLoanIds, setSelectedLoanIds, loanEntrySearch, setLoanEntrySearch, selectedMsc, setSelectedMsc,
    employeeSssSearch, setEmployeeSssSearch,
    loadingEmployerEmployees, rangePickerTarget, setRangePickerTarget, draft, entries, setEntries,
    selectedEmployer, chosenEmployeeIds, filteredContributionEmployees, availableLoanEntries,
    employeeTotal, calculatedTotal, amountDue, isTally, hasUnconfiguredEntries, hasLegacyLoanEntries,
    loadingPreviousEntries, selectedContributionEmployee, compensationEmployeeName, resetReportDraft,
    addSelectedEmployee, addAllEmployees, selectEmployeeForContribution, openEmployeePicker, updateLoanEntry,
    removeEntry, selectContributionRange, openReportEdit,
  } = form;

  useEffect(() => {
    if (openedRef.current || !initialReport) return;
    openedRef.current = true;
    openReportEdit(initialReport);
  }, [initialReport, openReportEdit]);

  const loadOutstandingLoans = useCallback((period?: { month: number; year: number }) => {
    if (!selectedEmployer) return Promise.reject(new Error("Select an employer before loading loan accounts."));
    return loadLoanRecords({
      employerId: selectedEmployer.id,
      ...(period ? { reportPeriod: period } : {}),
      forLoanEntry: true,
      forReportEntry: true,
    });
  }, [loadLoanRecords, selectedEmployer]);
  const openEntryPicker = () => void openEmployeePicker(loadReportableLoanAccounts);
  const addAllEntries = () => void addAllEmployees((period) => loadOutstandingLoans(period));
  const addPreviousEntriesForReport = () => kind === "LOAN"
    ? void form.addPreviousEntries((period) => loadOutstandingLoans(period))
    : addAllEntries();

  const close = () => {
    if (saving) return;
    resetReportDraft();
    onClose();
  };

  const save = async () => {
    if (!editReport || !selectedEmployer || !isTally) return;
    const reportLabel = kind === "CONTRIBUTION" ? "contribution" : "loan";
    const confirmed = window.confirm(`Update this ${reportLabel} report for ${editReport.employerName}?`);
    if (!confirmed) return;
    setSaving(true);
    setError("");
    try {
      const succeeded = await saveReportRequest({
        editReport,
        kind,
        employer: { id: editReport.employerId, name: editReport.employerName },
        prn: draft.prn,
        applicableMonth: Number(draft.month),
        applicableYear: Number(draft.year),
        amountDue: String(amountDue),
        entries,
        draftId: null,
        prnTrimmed: Boolean(draft.prn.trim()),
      }, { refreshSssRecords, setError, setNotice });
      if (succeeded) {
        resetReportDraft();
        onSaved?.();
      }
    } finally {
      setSaving(false);
    }
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (preview) void save();
    else setPreview(true);
  };

  const footer = (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-3 sm:px-7">
      <div className="text-xs font-semibold text-slate-600">
        {preview
          ? `${kind === "LOAN" ? "Loan Accounts" : "Employee Count"}: ${entries.length} · Calculated: ${formatMoney(calculatedTotal)}`
          : <>{kind === "LOAN" ? "Loan Accounts" : "Employees"}: <strong className="text-slate-900">{entries.length}</strong> · Amount Due: <strong className="text-slate-900">{formatMoney(amountDue)}</strong></>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={close} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
        {preview && <button type="button" onClick={() => setPreview(false)} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Back</button>}
        <button
          type="button"
          onClick={() => preview ? void save() : setPreview(true)}
          disabled={saving || !isTally || hasUnconfiguredEntries || hasLegacyLoanEntries || !selectedEmployer}
          className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {preview ? (saving ? "Updating..." : "Update Report") : "Review"}
        </button>
      </div>
    </div>
  );

  return (
    <Modal
      title="Edit SSS Report"
      subtitle="Correct the report information and employee breakdown."
      onClose={close}
      wide
      fullWidth
      footer={footer}
    >
      {error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {saving && <p role="status" className="mb-3 text-xs font-medium text-slate-500">Saving changes...</p>}
      {!editReport ? (
        <p role="status" className="text-sm text-slate-600">Loading report...</p>
      ) : !preview ? (
        <form id="sss-list-report-edit-form" onSubmit={onSubmit}>
          <ReportFields
            kind={kind}
            editReport={editReport}
            employers={selectedEmployer ? [selectedEmployer] : []}
            employer={selectedEmployer}
            draft={draft}
            setDraft={form.setDraft}
            existingLoanReportMonths={new Set()}
            existingContributionReportMonths={new Set()}
            currentYear={currentYear}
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
            onAddPrevious={addPreviousEntriesForReport}
            onAddAll={addAllEntries}
            onOpenEmployeePicker={openEntryPicker}
            onOpenContributionTable={() => setContributionTableOpen(true)}
          />
          <p role="note" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Amount Due must match the employee total before the report can be updated.</p>
        </form>
      ) : (
        <ReportPreview kind={kind} employer={selectedEmployer} draft={draft} entries={entries} year={Number(draft.year)} />
      )}

      {pickerOpen && (
        <EmployeeEntryPicker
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
          addSelected={(loanKeys) => addSelectedEmployee(loans.reportableLoanAccounts, loanKeys)}
        />
      )}

      {kind === "CONTRIBUTION" && rangePickerTarget !== null && (
        <CompensationRangePicker
          employeeName={compensationEmployeeName}
          onClose={() => setRangePickerTarget(null)}
          onSelect={selectContributionRange}
          year={Number(draft.year)}
        />
      )}

      {contributionTableOpen && (
        <ContributionTableDialog onClose={() => setContributionTableOpen(false)} year={Number(draft.year)} />
      )}
    </Modal>
  );
}
