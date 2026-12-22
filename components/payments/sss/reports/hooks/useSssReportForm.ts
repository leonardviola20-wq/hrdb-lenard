"use client";

import { useCallback, useMemo, useState } from "react";
import { getSssContributionBracketForYear } from "@/lib/sssContributionTable";
import { sortLoanRowsByEmployee } from "@/lib/loanReportGeneration";
import { getPreviousCalendarMonth } from "@/lib/previousCalendarMonth";
import { normalizeSssLoanAccountNumber, sssReportLoanEntryReferenceKey } from "@/lib/sssReportLoanEntry";
import { employeeName, loanReportEntryAmount, monthNames } from "../shared/format";
import type {
  DraftEntry, DraftFormState, Employee, PaymentKind, Report, ReportableLoanAccount, SavedEntry, SssLoan, SssReportDraft,
} from "../shared/types";

type UseSssReportFormArgs = {
  kind: PaymentKind;
  selectedEmployerId: string;
  currentMonth: number;
  currentYear: number;
  defaultToPreviousMonth?: boolean;
  reports: Report[];
  employers: EmployerRef[];
  setError: (message: string) => void;
  setNotice: (message: string) => void;
};

export type EmployerRef = { id: number; name: string; shortAddress: string | null; longAddress: string | null; sss: string | null; employees: Employee[] };

function sortContributionRowsByEmployee(entries: readonly DraftEntry[]): DraftEntry[] {
  return [...entries].sort((left, right) =>
    left.employeeName.localeCompare(right.employeeName, "en", { sensitivity: "base" }),
  );
}

/** Report create/edit form: draft fields, entries, employee/loan picker state and entry mutations. */
export function useSssReportForm(args: UseSssReportFormArgs) {
  const { kind, selectedEmployerId, currentMonth, currentYear, defaultToPreviousMonth = false, reports, employers, setError, setNotice } = args;
  const defaultPeriod = defaultToPreviousMonth
    ? getPreviousCalendarMonth(currentMonth, currentYear)
    : { month: currentMonth, year: currentYear };
  const [createOpen, setCreateOpen] = useState(false);
  const [editReport, setEditReport] = useState<Report | null>(null);
  const [preview, setPreview] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [employeeDropdownOpen, setEmployeeDropdownOpen] = useState(false);
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);
  const [loanEntrySearch, setLoanEntrySearch] = useState("");
  const [selectedMsc, setSelectedMsc] = useState("");
  const [employeeSssSearch, setEmployeeSssSearch] = useState("");
  const [contributionEmployees, setContributionEmployees] = useState<Employee[]>([]);
  const [loadingEmployerEmployees, setLoadingEmployerEmployees] = useState(false);
  const [loadingPreviousEntries, setLoadingPreviousEntries] = useState(false);
  const [pendingEmployee, setPendingEmployee] = useState<Employee | null>(null);
  const [rangePickerTarget, setRangePickerTarget] = useState<"new" | number | null>(null);
  const [draft, setDraftState] = useState<DraftFormState>({
    employerId: selectedEmployerId, prn: "", month: String(defaultPeriod.month), year: String(defaultPeriod.year), amountDue: "",
  });
  const [entries, setEntries] = useState<DraftEntry[]>([]);
  const appendEntries = (newEntries: DraftEntry[]) => setEntries((current) => {
    const updatedEntries = [...current, ...newEntries];
    return kind === "LOAN" ? sortLoanRowsByEmployee(updatedEntries) : sortContributionRowsByEmployee(updatedEntries);
  });

  const selectedEmployer = employers.find((employer) => String(employer.id) === draft.employerId) ?? null;
  const pickerEmployees = contributionEmployees;
  const employeeSearchQuery = employeeSssSearch.trim().toLocaleLowerCase();
  const employeeSearchDigits = employeeSssSearch.replace(/\D/g, "");
  const selectedContributionEmployee = pickerEmployees.find((candidate) => String(candidate.id) === selectedEmployeeId) ?? pendingEmployee;
  const rangeEmployee = pendingEmployee ?? pickerEmployees.find((employee) => String(employee.id) === selectedEmployeeId);
  const compensationEmployeeName = rangePickerTarget === "new"
    ? (rangeEmployee ? employeeName(rangeEmployee) : "Employee")
    : entries.find((entry) => entry.employeeId === rangePickerTarget)?.employeeName ?? "Employee";

  const chosenEmployeeIds = useMemo(() => new Set(entries.map((entry) => entry.employeeId)), [entries]);

  const filteredContributionEmployees = useMemo(() => pickerEmployees.filter((employee) => {
    if (!employeeSearchQuery) return true;
    const searchableName = [
      employeeName(employee),
      employee.firstName,
      employee.middleName,
      employee.lastName,
      employee.employeeCode,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    const searchableSssNumber = (employee.sssNumber ?? "").replace(/\D/g, "");
    return searchableName.includes(employeeSearchQuery)
      || (employeeSearchDigits.length > 0 && searchableSssNumber.includes(employeeSearchDigits));
  }), [pickerEmployees, employeeSearchQuery, employeeSearchDigits]);

  const availableLoanEntries = useMemo(() => {
    const needle = loanEntrySearch.trim().toLocaleLowerCase();
    const existingReferences = new Set(entries.map(sssReportLoanEntryReferenceKey).filter((key): key is string => key !== null));
    const existingAccountNumbers = new Set(entries
      .map((entry) => entry.loanAccountNumber ? normalizeSssLoanAccountNumber(entry.loanAccountNumber) : "")
      .filter(Boolean));
    return (loanAccounts: ReportableLoanAccount[]) => loanAccounts.filter((loan) =>
      !existingReferences.has(loan.key)
      && !existingAccountNumbers.has(normalizeSssLoanAccountNumber(loan.loanAccountNumber))
      && (!needle
        || loan.employeeName.toLocaleLowerCase().includes(needle)
        || (loan.employeeSssNumber ?? "").toLocaleLowerCase().includes(needle)
        || loan.loanAccountNumber.toLocaleLowerCase().includes(needle)));
  }, [entries, loanEntrySearch]);

  const existingLoanReportMonths = useMemo(() => {
    if (kind !== "LOAN" || !draft.employerId) return new Set<number>();
    return new Set(reports
      .filter((report) => report.kind === "LOAN"
        && report.employerId === Number(draft.employerId)
        && report.applicableYear === Number(draft.year))
      .map((report) => report.applicableMonth));
  }, [draft.employerId, draft.year, kind, reports]);

  const existingContributionReportMonths = useMemo(() => {
    if (kind !== "CONTRIBUTION" || !draft.employerId) return new Set<number>();
    return new Set(reports
      .filter((report) => report.kind === "CONTRIBUTION"
        && report.employerId === Number(draft.employerId)
        && report.applicableYear === Number(draft.year))
      .map((report) => report.applicableMonth));
  }, [draft.employerId, draft.year, kind, reports]);

  const setDraft = setDraftState;
  const visibleDraft = useMemo(() => {
    if (editReport || !draft.month || !draft.year) return draft;
    const selectedMonth = Number(draft.month);
    const monthIsOccupied = kind === "LOAN"
      ? existingLoanReportMonths.has(selectedMonth)
      : existingContributionReportMonths.has(selectedMonth);
    return monthIsOccupied ? { ...draft, month: "" } : draft;
  }, [draft, editReport, existingContributionReportMonths, existingLoanReportMonths, kind]);

  const employeeTotal = useCallback((entry: DraftEntry, year: number) => {
    if (kind === "LOAN") return Math.round((Number(entry.loanAmount) || 0) * 100) / 100;
    return getSssContributionBracketForYear(year, Number(entry.monthlySalaryCredit))?.total ?? 0;
  }, [kind]);

  const calculatedTotal = entries.reduce((sum, entry) => sum + employeeTotal(entry, Number(draft.year)), 0);
  const amountDue = Number(draft.amountDue);
  const hasLegacyLoanEntries = kind === "LOAN" && entries.some((entry) => sssReportLoanEntryReferenceKey(entry) === null);
  const hasUnconfiguredEntries = entries.some((entry) => kind === "CONTRIBUTION"
    ? !entry.monthlySalaryCredit
    : !sssReportLoanEntryReferenceKey(entry) || !entry.loanAccountNumber || !entry.loanAmount || Number(entry.loanAmount) <= 0);
  const isTally = entries.length > 0 && !hasUnconfiguredEntries && Number.isFinite(amountDue) && amountDue > 0
    && Math.round(calculatedTotal * 100) === Math.round(amountDue * 100);

  const resetReportDraft = useCallback(() => {
    setEditReport(null);
    setDraftState({ employerId: selectedEmployerId, prn: "", month: String(defaultPeriod.month), year: String(defaultPeriod.year), amountDue: "" });
    setEntries([]);
    setPendingEmployee(null);
    setPreview(false);
    setPickerOpen(false);
  }, [defaultPeriod.month, defaultPeriod.year, selectedEmployerId]);

  /** Opens an unsaved report form pre-filled from a saved draft (standalone editor route). */
  const openDraft = useCallback((savedDraft: SssReportDraft) => {
    setEditReport(null);
    setDraftState({
      employerId: savedDraft.employerId ? String(savedDraft.employerId) : selectedEmployerId,
      prn: savedDraft.prn,
      month: String(savedDraft.applicableMonth),
      year: String(savedDraft.applicableYear),
      amountDue: savedDraft.amountDue,
    });
    setEntries(kind === "LOAN" ? sortLoanRowsByEmployee(savedDraft.entries) : savedDraft.entries);
    setPendingEmployee(null);
    setPreview(false);
    setPickerOpen(false);
    setCreateOpen(true);
  }, [kind, selectedEmployerId]);

  const openCreate = useCallback(() => {
    resetReportDraft();
    setCreateOpen(true);
  }, [resetReportDraft]);

  const loanEntryFromLoan = (loan: SssLoan): DraftEntry => ({
    employeeId: loan.employeeId!,
    employeeCode: loan.employeeCode,
    employeeName: loan.employeeName,
    employeeSssNumber: loan.employeeSssNumber,
    employeeEmployerId: loan.employeeEmployerId,
    employeeEmployerName: loan.employeeEmployerName,
    sssLoanId: loan.id,
    loanId: null,
    loanAccountNumber: loan.loanAccountNumber,
    monthlySalaryCredit: null,
    loanAmount: loanReportEntryAmount(loan),
  });

  const loanEntryFromReportableLoan = (loan: ReportableLoanAccount): DraftEntry => ({
    employeeId: loan.employeeId,
    employeeCode: loan.employeeCode,
    employeeName: loan.employeeName,
    employeeSssNumber: loan.employeeSssNumber,
    employeeEmployerId: loan.employeeEmployerId,
    employeeEmployerName: loan.employeeEmployerName,
    sssLoanId: loan.sssLoanId,
    loanId: loan.loanId,
    loanAccountNumber: loan.loanAccountNumber,
    monthlySalaryCredit: null,
    loanAmount: Number(loan.monthlyPayment) > 0 ? loan.monthlyPayment : loan.monthlyAmortization,
  });

  const entryFromEmployee = (employee: Employee): DraftEntry => ({
    employeeId: employee.id,
    employeeCode: employee.employeeCode,
    employeeName: employeeName(employee),
    employeeSssNumber: employee.sssNumber,
    employeeEmployerId: employee.employerId ?? null,
    employeeEmployerName: employee.employerName ?? null,
    monthlySalaryCredit: null,
    loanAmount: "",
  });

  const addSelectedEmployee = (
    loanAccountsForEntry: ReportableLoanAccount[],
    selectedLoanKeys = selectedLoanIds,
  ) => {
    if (kind === "LOAN") {
      if (hasLegacyLoanEntries) return;
      const selectedLoans = loanAccountsForEntry.filter((loan) =>
        selectedLoanKeys.includes(loan.key)
        && !entries.some((entry) => sssReportLoanEntryReferenceKey(entry) === loan.key)
        && !entries.some((entry) => entry.loanAccountNumber
          && normalizeSssLoanAccountNumber(entry.loanAccountNumber) === normalizeSssLoanAccountNumber(loan.loanAccountNumber)));
      if (selectedLoans.length === 0) return;
      appendEntries(selectedLoans.map(loanEntryFromReportableLoan));
      setSelectedLoanIds([]);
      setLoanEntrySearch("");
      setPickerOpen(false);
      return;
    }
    const employee = pickerEmployees.find((candidate) => String(candidate.id) === selectedEmployeeId);
    if (!employee) return;
    appendEntries([{
      ...entryFromEmployee(employee),
      monthlySalaryCredit: Number(selectedMsc) || null,
    }]);
    setSelectedEmployeeId("");
    setSelectedMsc("");
    setEmployeeSssSearch("");
    setPickerOpen(false);
  };

  const selectEmployeeForContribution = (employee: Employee) => {
    setSelectedEmployeeId(String(employee.id));
    setPendingEmployee(employee);
    setSelectedMsc("");
    setRangePickerTarget("new");
  };

  const loadAllReportEmployees = async () => {
    const response = await fetch("/api/reports/sss/employees?all=true", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load SSS report employees");
    const employeeRows = data.employees as Employee[];
    setContributionEmployees(employeeRows);
    return employeeRows;
  };

  const openEmployeePicker = async (loadOutstandingLoans: () => Promise<unknown>) => {
    setSelectedEmployeeId("");
    setEmployeeDropdownOpen(false);
    setSelectedLoanIds([]);
    setLoanEntrySearch("");
    setEmployeeSssSearch("");
    setSelectedMsc("");
    setPendingEmployee(null);
    setContributionEmployees([]);
    setPickerOpen(true);
    setLoadingEmployerEmployees(true);
    setError("");
    try {
      if (kind === "LOAN") {
        if (!selectedEmployer) throw new Error("Select an employer before adding a loan account.");
        await loadOutstandingLoans();
        return;
      }
      await loadAllReportEmployees();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load SSS report employees");
    } finally {
      setLoadingEmployerEmployees(false);
    }
  };

  const addAllEmployees = async (
    loadOutstandingLoans: (period: { month: number; year: number }) => Promise<SssLoan[]>,
  ) => {
    if (!selectedEmployer) return;
    if (kind === "LOAN" && hasLegacyLoanEntries) {
      setError("Remove each older employee-only loan row and re-add its saved loan account before adding more loans.");
      return;
    }
    setLoadingEmployerEmployees(true);
    setError("");
    try {
      if (kind === "LOAN") {
        const month = Number(draft.month);
        const year = Number(draft.year);
        if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
          setError("Select a valid applicable month and year before adding active loan accounts.");
          return;
        }
        const loans = await loadOutstandingLoans({ month, year });
        const alreadySelected = new Set(entries.map((entry) => entry.sssLoanId).filter((id): id is number => typeof id === "number"));
        const alreadySelectedAccountNumbers = new Set(entries
          .map((entry) => entry.loanAccountNumber ? normalizeSssLoanAccountNumber(entry.loanAccountNumber) : "")
          .filter(Boolean));
        const availableLoans = loans.filter((loan) => loan.employeeId !== null && loan.reportTiming === "DUE"
          && !alreadySelected.has(loan.id)
          && !alreadySelectedAccountNumbers.has(normalizeSssLoanAccountNumber(loan.loanAccountNumber)));
        if (availableLoans.length === 0) {
          setNotice("No unselected current-month active loan accounts are available.");
          return;
        }
        if (!window.confirm(`Add ${availableLoans.length} current-month active loan account${availableLoans.length === 1 ? "" : "s"} for ${selectedEmployer.name}? Each amount starts with the scheduled payment and can be adjusted to match SSS.`)) return;
        appendEntries(availableLoans.map(loanEntryFromLoan));
        return;
      }
      const alreadySelected = new Set(entries.map((entry) => entry.employeeId));
      const availableEmployees = (await loadAllReportEmployees()).filter((employee) => !alreadySelected.has(employee.id));
      if (availableEmployees.length === 0) {
        setNotice("All employees from the database are already in this report.");
        return;
      }
      if (!window.confirm(`Add all ${availableEmployees.length} employees from the database, including inactive employees and employees without an employer? You can set each employee's contribution range in the report.`)) return;
      appendEntries(availableEmployees.map(entryFromEmployee));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load SSS report employees");
    } finally {
      setLoadingEmployerEmployees(false);
    }
  };

  const addPreviousEntries = async (
    loadOutstandingLoans: (period: { month: number; year: number }) => Promise<SssLoan[]>,
    reloadReports?: (employerId: number) => Promise<Report[]>,
  ) => {
    if (!selectedEmployer) return;
    if (kind === "LOAN" && hasLegacyLoanEntries) {
      setError("Remove each older employee-only loan row and re-add its saved loan account before adding previous loan entries.");
      return;
    }
    const month = Number(draft.month);
    const year = Number(draft.year);
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
      setError("Select a valid applicable month and year before adding previous entries.");
      return;
    }
    const previousMonth = month === 1 ? 12 : month - 1;
    const previousYear = month === 1 ? year - 1 : year;
    setLoadingPreviousEntries(true);
    setError("");
    setNotice("");
    try {
      if (kind === "LOAN") {
        const loans = await loadOutstandingLoans({ month: previousMonth, year: previousYear });
        const existingLoanIds = new Set(entries.map((entry) => entry.sssLoanId));
        const existingAccountNumbers = new Set(entries
          .map((entry) => entry.loanAccountNumber ? normalizeSssLoanAccountNumber(entry.loanAccountNumber) : "")
          .filter(Boolean));
        const newLoanEntries = loans.filter((loan) => loan.employeeId !== null
          && !existingLoanIds.has(loan.id)
          && !existingAccountNumbers.has(normalizeSssLoanAccountNumber(loan.loanAccountNumber))).map(loanEntryFromLoan);
        if (newLoanEntries.length === 0) {
          setNotice(`No new active loan accounts are due for ${selectedEmployer.name} in ${monthNames[previousMonth - 1]} ${previousYear}.`);
          return;
        }
        appendEntries(newLoanEntries);
        setNotice(`Added ${newLoanEntries.length} loan account${newLoanEntries.length === 1 ? "" : "s"} from ${monthNames[previousMonth - 1]} ${previousYear}.`);
        return;
      }
      if (!reloadReports) throw new Error("Unable to refresh SSS reports before loading previous entries.");
      const currentReports = await reloadReports(selectedEmployer.id);
      const previousReport = currentReports
        .filter((report) => report.kind === kind
          && report.employerId === selectedEmployer.id
          && report.applicableMonth === previousMonth
          && report.applicableYear === previousYear)
        .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime())[0];
      if (!previousReport) {
        throw new Error(`No ${kind === "CONTRIBUTION" ? "contribution" : "loan"} report was found for ${selectedEmployer.name} in ${monthNames[previousMonth - 1]} ${previousYear}.`);
      }
      const alreadySelected = new Set(entries.map((entry) => entry.employeeId));
      // Entries saved for a since-deleted employee keep their snapshot fields but have
      // `employeeId: null` (FK onDelete: SetNull). A new draft must not carry them —
      // the drafts API rejects non-positive employee ids.
      const previousEntries = previousReport.entries;
      const skippedEntries = previousEntries.filter((entry) => entry.employeeId === null || !Number.isSafeInteger(entry.employeeId) || entry.employeeId <= 0);
      const skippedByEmployee = skippedEntries.filter((entry, index, list) =>
        list.findIndex((other) => other.employeeCode === entry.employeeCode) === index);
      const newEntries = previousEntries
        .filter((entry): entry is SavedEntry & { employeeId: number } => entry.employeeId !== null && Number.isSafeInteger(entry.employeeId) && entry.employeeId > 0)
        .filter((entry) => !alreadySelected.has(entry.employeeId))
        .filter((entry, index, list) => list.findIndex((other) => other.employeeId === entry.employeeId) === index)
        .map((entry): DraftEntry => ({
          employeeId: entry.employeeId,
          employeeCode: entry.employeeCode,
          employeeName: entry.employeeName,
          employeeSssNumber: entry.employeeSssNumber,
          employeeEmployerId: entry.employeeEmployerId,
          employeeEmployerName: entry.employeeEmployerName,
          monthlySalaryCredit: null,
          loanAmount: "",
        }));
      const skippedNotice = skippedByEmployee.length > 0
        ? ` Skipped ${skippedByEmployee.length} former employee${skippedByEmployee.length === 1 ? "" : "s"} no longer in the employee list: ${skippedByEmployee.map((entry) => entry.employeeName).join(", ")}.`
        : "";
      if (newEntries.length === 0) {
        setNotice(`All employees from the previous month are already in this report.${skippedNotice}`);
        return;
      }
      setEntries((current) => {
        const currentIds = new Set(current.map((entry) => entry.employeeId));
        return sortContributionRowsByEmployee([
          ...current,
          ...newEntries.filter((entry) => !currentIds.has(entry.employeeId)),
        ]);
      });
      setNotice(`Added ${newEntries.length} employee${newEntries.length === 1 ? "" : "s"} from ${monthNames[previousMonth - 1]} ${previousYear}. Enter their ${kind === "CONTRIBUTION" ? "MSC" : "loan amount"} to complete the report.${skippedNotice}`);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load previous SSS report entries");
    } finally {
      setLoadingPreviousEntries(false);
    }
  };

  const updateEntry = (employeeId: number, changes: Partial<DraftEntry>) => {
    setEntries((current) => current.map((entry) => entry.employeeId === employeeId ? { ...entry, ...changes } : entry));
  };

  const updateLoanEntry = (loanKey: string, changes: Partial<DraftEntry>) => {
    setEntries((current) => current.map((entry) => sssReportLoanEntryReferenceKey(entry) === loanKey ? { ...entry, ...changes } : entry));
  };

  const removeEntry = (index: number, entry: DraftEntry) => {
    setEntries((current) => current.filter((row, rowIndex) => kind === "LOAN" ? rowIndex !== index : row.employeeId !== entry.employeeId));
  };

  const selectContributionRange = (monthlySalaryCredit: number) => {
    if (rangePickerTarget === "new") {
      const employee = pendingEmployee ?? pickerEmployees.find((candidate) => String(candidate.id) === selectedEmployeeId);
      if (employee) {
        const newEntry = {
          ...entryFromEmployee(employee),
          employeeEmployerId: employee.employerId ?? selectedEmployer?.id ?? null,
          employeeEmployerName: employee.employerName ?? selectedEmployer?.name ?? null,
          monthlySalaryCredit,
        };
        setEntries((current) => current.some((entry) => entry.employeeId === employee.id)
          ? current
          : sortContributionRowsByEmployee([...current, newEntry]));
        setPendingEmployee(null);
        setSelectedEmployeeId("");
        setEmployeeSssSearch("");
        setPickerOpen(false);
      }
    } else if (typeof rangePickerTarget === "number") updateEntry(rangePickerTarget, { monthlySalaryCredit });
    setRangePickerTarget(null);
  };

  const openReportEdit = (report: Report) => {
    setEditReport(report);
    setDraftState({
      employerId: String(report.employerId),
      prn: report.prn,
      month: String(report.applicableMonth),
      year: String(report.applicableYear),
      amountDue: report.amountDue,
    });
    // Saved entries for since-deleted employees carry `employeeId: null`; the draft/edit
    // API requires positive employee ids, so they are left out of the editable draft.
    // `0` is kept: list-row adapters use it as a placeholder for rows without an id.
    const reportEntries = report.entries
      .filter((entry): entry is SavedEntry & { employeeId: number } => entry.employeeId !== null)
      .map((entry) => ({
        employeeId: entry.employeeId,
        employeeCode: entry.employeeCode,
        employeeName: entry.employeeName,
        employeeSssNumber: entry.employeeSssNumber,
        employeeEmployerId: entry.employeeEmployerId,
        employeeEmployerName: entry.employeeEmployerName,
        sssLoanId: entry.sssLoanId,
        loanId: entry.loanId,
        loanAccountNumber: entry.loanAccountNumber,
        monthlySalaryCredit: entry.monthlySalaryCredit === null ? null : Number(entry.monthlySalaryCredit),
        loanAmount: entry.loanAmount,
      }));
    setEntries(kind === "LOAN" ? sortLoanRowsByEmployee(reportEntries) : reportEntries);
    setPreview(false);
    setPickerOpen(false);
    setCreateOpen(true);
  };

  return {
    createOpen, setCreateOpen, editReport, preview, setPreview,
    pickerOpen, setPickerOpen, selectedEmployeeId, setSelectedEmployeeId,
    employeeDropdownOpen, setEmployeeDropdownOpen, selectedLoanIds, setSelectedLoanIds,
    loanEntrySearch, setLoanEntrySearch, selectedMsc, setSelectedMsc,
    employeeSssSearch, setEmployeeSssSearch, contributionEmployees, setContributionEmployees,
    loadingEmployerEmployees, loadingPreviousEntries, pendingEmployee, setPendingEmployee,
    rangePickerTarget, setRangePickerTarget,     draft: visibleDraft, setDraft, entries, setEntries,
    selectedEmployer, chosenEmployeeIds, filteredContributionEmployees, availableLoanEntries,
    existingLoanReportMonths, existingContributionReportMonths, employeeTotal, calculatedTotal, amountDue,
    hasLegacyLoanEntries, hasUnconfiguredEntries, isTally,
    selectedContributionEmployee, compensationEmployeeName, pickerEmployees,
    resetReportDraft, openCreate, openDraft, addSelectedEmployee, selectEmployeeForContribution,
    loadAllReportEmployees, openEmployeePicker, addAllEmployees, addPreviousEntries,
    updateEntry, updateLoanEntry, removeEntry, selectContributionRange, openReportEdit,
  };
}
