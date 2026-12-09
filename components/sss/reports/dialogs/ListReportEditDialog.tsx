"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "../shared/Modal";
import { ReportPreview } from "../tables/ReportsTables";
import { EmployeeEntriesSection } from "./EmployeeEntriesSection";
import { EmployeeEntryPicker } from "../shared/EmployeeEntryPicker";
import { CompensationRangePicker } from "../shared/CompensationRangePicker";
import { ContributionTableDialog } from "./ReportDialogs";
import { ReportFields } from "./ReportFields";
import { useSssReportForm } from "../hooks/useSssReportForm";
import { saveReportRequest } from "../routines/reportCrud";
import { contributionReportAsReport } from "../routines/listReportAdapter";
import { formatMoney } from "../shared/format";
import type { Report } from "../shared/types";
import type { ContributionReport } from "@/components/contribution-provider/types";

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
  const initialReport = useRef<Report>((report ?? (row ? contributionReportAsReport(row) : null)) as Report);
  const openedRef = useRef(false);

  const form = useSssReportForm({
    kind: "CONTRIBUTION",
    selectedEmployerId: "",
    currentMonth,
    currentYear,
    reports: [],
    employers: [],
    setError,
    setNotice: () => { },
  });
  const {
    editReport, pickerOpen, setPickerOpen, selectedEmployeeId, employeeDropdownOpen, setEmployeeDropdownOpen,
    loanEntrySearch, setLoanEntrySearch, selectedMsc, setSelectedMsc, employeeSssSearch, setEmployeeSssSearch,
    loadingEmployerEmployees, rangePickerTarget, setRangePickerTarget, draft, entries, setEntries,
    selectedEmployer, chosenEmployeeIds, filteredContributionEmployees, availableLoanEntries,
    employeeTotal, calculatedTotal, amountDue, isTally, hasUnconfiguredEntries, hasLegacyLoanEntries,
    loadingPreviousEntries, selectedContributionEmployee, compensationEmployeeName, resetReportDraft,
    addSelectedEmployee, addAllEmployees, selectEmployeeForContribution, openEmployeePicker, updateLoanEntry,
    removeEntry, selectContributionRange, openReportEdit,
  } = form;

  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    openReportEdit(initialReport.current);
  }, [openReportEdit]);

  const close = () => {
    if (saving) return;
    resetReportDraft();
    onClose();
  };

  const save = async () => {
    if (!editReport || !selectedEmployer || !isTally) return;
    const confirmed = window.confirm(`Update this contribution report for ${editReport.employerName}?`);
    if (!confirmed) return;
    setSaving(true);
    setError("");
    try {
      const succeeded = await saveReportRequest({
        editReport,
        kind: "CONTRIBUTION",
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
        {preview ? `Employee Count: ${entries.length} · Calculated: ${formatMoney(calculatedTotal)}` : <>Employees: <strong className="text-slate-900">{entries.length}</strong> · Amount Due: <strong className="text-slate-900">{formatMoney(amountDue)}</strong></>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={close} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
        {preview && <button type="button" onClick={() => setPreview(false)} disabled={saving} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Back</button>}
        <button
          type="button"
          disabled={saving || (!preview && (!isTally || hasUnconfiguredEntries || hasLegacyLoanEntries))}
          form="sss-list-report-edit-form"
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
            kind="CONTRIBUTION"
            editReport={editReport}
            employers={selectedEmployer ? [selectedEmployer] : []}
            draft={draft}
            setDraft={form.setDraft}
            existingLoanReportMonths={new Set()}
            existingContributionReportMonths={new Set()}
            currentYear={currentYear}
            clearError={() => setError("")}
            clearEntries={() => setEntries([])}
          />
          <EmployeeEntriesSection
            kind="CONTRIBUTION"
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
            onAddPrevious={() => void addAllEmployees(async () => [])}
            onAddAll={() => void addAllEmployees(async () => [])}
            onOpenEmployeePicker={() => void openEmployeePicker(async () => { })}
            onOpenContributionTable={() => setContributionTableOpen(true)}
          />
          <p role="note" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Amount Due must match the employee total before the report can be updated.</p>
        </form>
      ) : (
        <ReportPreview kind="CONTRIBUTION" employer={selectedEmployer} draft={draft} entries={entries} year={Number(draft.year)} />
      )}

      {pickerOpen && (
        <EmployeeEntryPicker
          kind="CONTRIBUTION"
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
          availableLoanEntries={availableLoanEntries([])}
          loadingLoans={false}
          selectedLoanIds={[]}
          setSelectedLoanIds={() => { }}
          addSelected={() => addSelectedEmployee([])}
        />
      )}

      {rangePickerTarget !== null && (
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
