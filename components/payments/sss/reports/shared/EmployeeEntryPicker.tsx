"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { Field } from "./SmallComponents";
import { formatMoney } from "./format";
import { inputClass } from "./constants";
import { getSssLoanTypeLabel } from "@/lib/sssLoanTypes";
import type { Employee, PaymentKind, ReportableLoanAccount } from "./types";

/** Employee / loan-account entry picker shown over the report form. */
export function EmployeeEntryPicker({
  kind, onClose, employeeSssSearch, setEmployeeSssSearch, loanEntrySearch, setLoanEntrySearch,
  filteredContributionEmployees, chosenEmployeeIds, selectedEmployeeId, selectEmployeeForContribution,
  selectedContributionEmployee, employeeDropdownOpen, setEmployeeDropdownOpen, loadingEmployerEmployees,
  selectedMsc, setSelectedMsc, setRangePickerTarget,
  availableLoanEntries, loadingLoans, selectedLoanIds, setSelectedLoanIds, addSelected,
}: {
  kind: PaymentKind;
  onClose: () => void;
  employeeSssSearch: string;
  setEmployeeSssSearch: (value: string) => void;
  loanEntrySearch: string;
  setLoanEntrySearch: (value: string) => void;
  filteredContributionEmployees: Employee[];
  chosenEmployeeIds: Set<number>;
  selectedEmployeeId: string;
  selectEmployeeForContribution: (employee: Employee) => void;
  selectedContributionEmployee: Employee | null;
  employeeDropdownOpen: boolean;
  setEmployeeDropdownOpen: (open: boolean) => void;
  loadingEmployerEmployees: boolean;
  selectedMsc: string;
  setSelectedMsc: (value: string) => void;
  setRangePickerTarget: (target: "new") => void;
  availableLoanEntries: ReportableLoanAccount[];
  loadingLoans: boolean;
  selectedLoanIds: string[];
  setSelectedLoanIds: (updater: (current: string[]) => string[]) => void;
  addSelected: (loanKeys?: string[]) => void;
}) {
  const employeeDropdownRef = useRef<HTMLDivElement | null>(null);
  const [showActiveOnly, setShowActiveOnly] = useState(true);
  useEffect(() => {
    if (!employeeDropdownOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (employeeDropdownRef.current && !employeeDropdownRef.current.contains(event.target as Node)) {
        setEmployeeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [employeeDropdownOpen, setEmployeeDropdownOpen]);

  const employeeName = (employee: Pick<Employee, "firstName" | "middleName" | "lastName">) => {
    const middleInitial = employee.middleName?.trim().charAt(0);
    return `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`;
  };

  const dropdownOptions = filteredContributionEmployees
    .filter((employee) => !chosenEmployeeIds.has(employee.id) || String(employee.id) === selectedEmployeeId);
  const searchMatches = filteredContributionEmployees.filter((employee) => !chosenEmployeeIds.has(employee.id));
  const visibleLoanEntries = showActiveOnly
    ? availableLoanEntries.filter((loan) => loan.status === "ACTIVE")
    : availableLoanEntries;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden overscroll-none bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="employee-entry-title" className="flex h-[min(80dvh,42rem)] w-full max-w-xl flex-col rounded-2xl bg-white p-4 shadow-2xl sm:p-6">
        <div className="flex shrink-0 items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-blue-700">{kind === "CONTRIBUTION" ? "Contribution entry" : "Loan entry"}</p><h3 id="employee-entry-title" className="mt-1 text-lg font-bold text-slate-900">{kind === "CONTRIBUTION" ? "Select employee" : "Select loan account"}</h3><p className="mt-1 text-xs text-slate-700">{kind === "CONTRIBUTION" ? "Choose any employee from the database, regardless of employer or status." : "Choose any saved loan account linked to an employee, regardless of status or report period."}</p></div><button type="button" onClick={onClose} aria-label="Close" title="Close" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><XMarkIcon className="h-5 w-5" /></button></div>
        <div className="mt-5 min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
          {kind === "CONTRIBUTION" && <Field label="Search by employee name or SS Number"><input type="search" value={employeeSssSearch} onChange={(event) => setEmployeeSssSearch(event.target.value)} className={inputClass} placeholder="Type a name or SS Number" autoComplete="off" /></Field>}
          {kind === "LOAN" && <Field label="Search by name or SS Number"><input type="search" value={loanEntrySearch} onChange={(event) => setLoanEntrySearch(event.target.value)} className={inputClass} placeholder="Type a name or SS Number" autoComplete="off" /></Field>}
          {kind === "LOAN" && <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={showActiveOnly} onChange={(event) => setShowActiveOnly(event.target.checked)} className="rounded accent-blue-600" />Show active only</label>}
          {kind === "CONTRIBUTION" && employeeSssSearch.trim() && <div className="-mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white" role="listbox" aria-label="Matching employees">
            {searchMatches.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">No employees match this name or SS Number.</p>}
            {searchMatches.map((employee) => <button key={employee.id} type="button" role="option" aria-selected={selectedEmployeeId === String(employee.id)} onClick={() => selectEmployeeForContribution(employee)} className={`block w-full border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-blue-50 ${selectedEmployeeId === String(employee.id) ? "bg-blue-50" : "bg-white"}`}><span className="block text-sm font-bold text-slate-900">{employeeName(employee)} <span className="font-mono font-medium">· {employee.sssNumber || "No SS Number"}</span></span></button>)}
          </div>}
          {kind === "CONTRIBUTION"
            ? <Field label="Employee from database" required><div ref={employeeDropdownRef} className="relative"><button type="button" disabled={loadingEmployerEmployees} onClick={() => setEmployeeDropdownOpen(!employeeDropdownOpen)} className={`${inputClass} flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`} aria-haspopup="listbox" aria-expanded={employeeDropdownOpen}><span className="min-w-0 truncate">{loadingEmployerEmployees ? "Loading employees..." : selectedContributionEmployee ? <><span className="font-bold text-slate-900">{employeeName(selectedContributionEmployee)}</span> <span className="font-mono font-medium text-slate-600">· {selectedContributionEmployee.sssNumber || "Not set"}</span></> : "Select employee"}</span><ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-600" /></button>{employeeDropdownOpen && !loadingEmployerEmployees && <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg" role="listbox" aria-label="Employees from database">{dropdownOptions.length === 0 ? <p className="px-3 py-2 text-sm text-slate-500">No employees available.</p> : dropdownOptions.map((employee) => <button key={employee.id} type="button" role="option" aria-selected={selectedEmployeeId === String(employee.id)} onClick={() => { selectEmployeeForContribution(employee); setEmployeeDropdownOpen(false); }} className={`block w-full border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-blue-50 ${selectedEmployeeId === String(employee.id) ? "bg-blue-50" : "bg-white"}`}><span className="block text-sm font-bold text-slate-900">{employeeName(employee)} <span className="font-mono font-medium text-slate-600">· {employee.sssNumber || "Not set"}</span></span></button>)}</div>}</div></Field>
            : <div className="block min-w-0">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Loan Account <span className="ml-1 text-rose-600">*</span></span>
              <div className="overflow-hidden rounded-lg border border-slate-300" role="group" aria-label="Loan accounts">
                <div className="grid grid-cols-[minmax(0,1fr)_2rem_minmax(5.5rem,auto)] gap-2 border-b border-slate-200 bg-slate-50 px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-700 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7.5rem] sm:gap-3 sm:px-3">
                  <span>Name</span><span className="text-center sm:hidden">Type</span><span className="hidden sm:block">Loan Account Number</span><span className="text-right"><span className="sm:hidden">Amount</span><span className="hidden sm:inline">Loan Amount</span></span>
                </div>
                <div className="max-h-60 overflow-y-auto sm:overflow-x-hidden">
                  <p className="sr-only">Active accounts are shown in green. Inactive accounts are shown in amber.</p>
                  {loadingLoans ? <p className="px-3 py-4 text-center text-sm text-slate-700">Loading loan accounts...</p> : <>
                    <div className="sm:hidden">
                      {visibleLoanEntries.map((loan) => (
                        <button
                          key={loan.key}
                          type="button"
                          title={`Add loan account ${loan.loanAccountNumber}`}
                          onClick={() => addSelected([loan.key])}
                          className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_2rem_minmax(5.5rem,auto)] items-center gap-2 border-b border-slate-100 px-2 py-2.5 text-left text-sm last:border-b-0 hover:bg-blue-50 ${selectedLoanIds.includes(loan.key) ? "bg-blue-50" : loan.status === "ACTIVE" ? "bg-emerald-50" : "bg-amber-50"}`}
                        >
                          <span className="flex min-w-0 items-center gap-2 font-medium text-slate-900">
                            <span className="truncate">{loan.employeeName}</span>
                            <span className="sr-only">{loan.loanAccountNumber} · {loan.status === "ACTIVE" ? "Active" : "Inactive"}</span>
                          </span>
                          <span className="text-center text-xs font-bold text-slate-700" title={loan.loanType ? getSssLoanTypeLabel(loan.loanType) : "Loan type unavailable"} aria-label={`Loan type ${loan.loanType ? getSssLoanTypeLabel(loan.loanType) : "unavailable"}`}>{loan.loanType ?? "—"}</span>
                          <span className="text-right font-semibold tabular-nums text-slate-900">
                            {formatMoney(Number(loan.monthlyPayment) > 0 ? loan.monthlyPayment : loan.monthlyAmortization)}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="hidden sm:block">
                      {visibleLoanEntries.map((loan) => (
                        <label key={loan.key} className={`grid min-w-0 cursor-pointer grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7.5rem] items-center gap-3 border-b border-slate-100 px-3 py-2.5 text-sm last:border-b-0 hover:bg-blue-50 ${selectedLoanIds.includes(loan.key) ? "bg-blue-50" : loan.status === "ACTIVE" ? "bg-emerald-50" : "bg-amber-50"}`}>
                          <span className="flex min-w-0 items-center gap-2 font-medium text-slate-900">
                            <input
                              type="checkbox"
                              name="loan-account"
                              value={loan.key}
                              checked={selectedLoanIds.includes(loan.key)}
                              onChange={() => setSelectedLoanIds((current) => current.includes(loan.key)
                                ? current.filter((id) => id !== loan.key)
                                : [...current, loan.key])}
                              className="hidden shrink-0 rounded accent-blue-600 sm:block"
                            />
                            <span className="truncate">{loan.employeeName}</span>
                            <span className="sr-only">{loan.status === "ACTIVE" ? "Active" : "Inactive"}</span>
                          </span>
                          <span className="truncate font-mono text-xs text-slate-700">{loan.loanAccountNumber}</span>
                          <span className="text-right font-semibold tabular-nums text-slate-900">
                            {formatMoney(Number(loan.monthlyPayment) > 0 ? loan.monthlyPayment : loan.monthlyAmortization)}
                          </span>
                        </label>
                      ))}
                    </div>
                  </>}
                  {!loadingLoans && visibleLoanEntries.length === 0 && (
                    <p className="px-3 py-4 text-center text-sm text-slate-700">
                      {availableLoanEntries.length > 0
                        ? "No active loan accounts match these filters."
                        : loanEntrySearch.trim()
                          ? "No loan accounts match this name or SS Number."
                          : "No unselected saved loan accounts are available."}
                    </p>
                  )}
                </div>
              </div>
            </div>}
          {kind === "CONTRIBUTION" && <Field label="MSC"><button type="button" disabled={!selectedEmployeeId} onClick={() => setRangePickerTarget("new")} className={`${inputClass} flex items-center justify-between text-left disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`}><span>{selectedMsc ? formatMoney(Number(selectedMsc)) : selectedEmployeeId ? "Select range" : "Select an employee first"}</span><ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-600" /></button></Field>}
        </div>
        <div className="mt-4 flex shrink-0 justify-end gap-2"><button type="button" onClick={onClose} className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>{kind === "LOAN" && <button type="button" disabled={loadingLoans || selectedLoanIds.length === 0} onClick={() => addSelected()} className="hidden h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"><CheckIcon className="h-4 w-4" /> Add {selectedLoanIds.length} Account{selectedLoanIds.length === 1 ? "" : "s"}</button>}</div>
      </section>
    </div>
  );
}
