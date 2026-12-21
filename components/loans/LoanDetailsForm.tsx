"use client";

import { useState, type FormEventHandler } from "react";
import { createLoan, updateLoan, type LoanEmployee, type LoanRow } from "@/app/actions/loans";
import { getLoanReportPerCutoffAmount, formatLoanReportMonthlyAmount } from "@/lib/loanReportMonthly";
import { getSssLoanStartDate, parseSssLoanDateOnly } from "@/lib/sssLoanBalance";
import { toSssLoanTypeCode } from "@/lib/sssLoanTypes";
import { INACTIVE_LOAN_REASONS } from "@/lib/loanStatusReason";

type Props = {
  employees: LoanEmployee[];
  /** Employees linked to detached loans must stay selectable so edit mode can restore the original choice. */
  extraEmployeeNames?: Map<number, string>;
  provider: "SSS" | "PAGIBIG";
  editingLoan?: LoanRow;
  initialEmployeeId?: number;
  lockEmployeeSelection?: boolean;
  onSaved: () => void;
  onCancel: () => void;
};

const inputClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1.5 block text-sm font-semibold text-slate-700";

const sssLoanTypes = ["Salary", "Calamity", "Emergency"];
const pagibigLoanTypes = ["MPL", "Calamity", "Emergency", "SAFE"];

export default function LoanDetailsForm({
  employees, provider, editingLoan, initialEmployeeId, lockEmployeeSelection = false, extraEmployeeNames, onSaved, onCancel,
}: Props) {
  const isPagibig = provider === "PAGIBIG";
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    String(initialEmployeeId ?? editingLoan?.employeeId ?? ""),
  );
  const selectedEmployee = employees.find((employee) => String(employee.id) === selectedEmployeeId);
  const selectedEmployeeSssNumber = selectedEmployee?.sssNumber
    ?? (editingLoan?.employeeId !== null
      && editingLoan?.employeeId !== undefined
      && String(editingLoan.employeeId) === selectedEmployeeId
      ? editingLoan.employeeSssNumber
      : null);
  const eligibleEmployees = employees.filter((employee) =>
    isPagibig || Boolean(employee.biometricNo?.trim()) || employee.id === editingLoan?.employeeId,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loanTypeValue, setLoanTypeValue] = useState(editingLoan?.loanType ?? "");
  const [loanDateValue, setLoanDateValue] = useState(editingLoan?.loanDate ?? "");
  const [statusValue, setStatusValue] = useState<LoanRow["status"]>(editingLoan?.status ?? "ACTIVE");
  const [monthlyAmortizationValue, setMonthlyAmortizationValue] = useState(editingLoan?.monthlyAmortization ?? "");
  const sssLoanType = provider === "SSS" ? toSssLoanTypeCode(loanTypeValue) : null;
  const parsedLoanDate = provider === "SSS" ? parseSssLoanDateOnly(loanDateValue) : null;
  const startOfPayment = parsedLoanDate && sssLoanType
    ? getSssLoanStartDate(parsedLoanDate, sssLoanType)
    : null;
  const formattedStartOfPayment = startOfPayment
    ? new Intl.DateTimeFormat("en-PH", {
      month: "long",
      day: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    }).format(startOfPayment)
    : "—";
  const perCutoffAmount = /^\d+(?:\.\d{1,2})?$/.test(monthlyAmortizationValue)
    && Number(monthlyAmortizationValue) > 0
    ? getLoanReportPerCutoffAmount(monthlyAmortizationValue)
    : null;

  const submit: FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setError("");
    const shared = {
      employeeId: Number(data.get("employeeId")),
      provider,
      loanType: String(data.get("loanType")),
      loanAccountNumber: String(data.get("loanAccountNumber")),
      loanDate: String(data.get("loanDate") ?? ""),
      terms: String(data.get("terms") ?? ""),
      status: String(data.get("status") ?? "ACTIVE"),
      statusReason: String(data.get("statusReason") ?? ""),
      totalAmount: String(data.get("totalAmount")),
      monthlyAmortization: String(data.get("monthlyAmortization")),
    };
    try {
      if (editingLoan) {
        await updateLoan({ ...shared, id: editingLoan.id });
      } else {
        await createLoan(shared);
      }
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save the loan.");
    } finally {
      setSaving(false);
    }
  };

  const loanTypeOptions = isPagibig ? pagibigLoanTypes : sssLoanTypes;
  return (
    <form onSubmit={submit} className="grid gap-4" key={provider}>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        {provider === "SSS" && (
          <div className="sm:col-span-2 border-b border-slate-200 pb-2">
            <h3 className="text-sm font-bold text-slate-900">Employee Details</h3>
          </div>
        )}
        <div>
          {lockEmployeeSelection ? (
            <>
              <p className={labelClass}>Employee <span className="text-red-600">*</span></p>
              <input type="hidden" name="employeeId" value={selectedEmployeeId} />
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                <p className="text-sm font-semibold text-slate-900">{selectedEmployee?.fullName ?? "Employee unavailable"}</p>
              </div>
              {!selectedEmployee?.biometricNo?.trim() && (
                <p role="alert" className="mt-1 text-sm text-rose-700">
                  An employee with a Biometric Number is required for an SSS loan.
                </p>
              )}
            </>
          ) : (
            <>
              <label htmlFor="loan-employee" className={labelClass}>Employee <span className="text-red-600">*</span></label>
              <select
                id="loan-employee"
                name="employeeId"
                required
                value={selectedEmployeeId}
                onChange={(event) => setSelectedEmployeeId(event.target.value)}
                className={inputClass}
              >
                <option value="" disabled>Select employee</option>
                {editingLoan?.employeeId && !employees.some((employee) => employee.id === editingLoan.employeeId) && (
                  <option value={editingLoan.employeeId}>
                    {extraEmployeeNames?.get(editingLoan.employeeId) ?? editingLoan.employeeName}
                  </option>
                )}
                {eligibleEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName}
                  </option>
                ))}
              </select>
              {provider === "SSS" && eligibleEmployees.length === 0 && (
                <p role="status" className="mt-1 text-sm text-slate-700">
                  No employees with a Biometric Number are available.
                </p>
              )}
            </>
          )}
        </div>
        {provider === "SSS" && selectedEmployeeId && (
          <div>
            <label htmlFor="loan-employee-sss-number" className={labelClass}>SSS Number</label>
            <output
              id="loan-employee-sss-number"
              className="flex h-11 w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900"
            >
              {selectedEmployeeSssNumber || "—"}
            </output>
          </div>
        )}
        {provider === "SSS" && (
          <div className="sm:col-span-2 border-b border-slate-200 pb-2">
            <h3 className="text-sm font-bold text-slate-900">Loan Details</h3>
          </div>
        )}
        <div>
          <label htmlFor="loan-type" className={labelClass}>Loan Type <span className="text-red-600">*</span></label>
          <select
            id="loan-type"
            name="loanType"
            required
            value={loanTypeValue}
            onChange={(event) => setLoanTypeValue(event.target.value)}
            className={inputClass}
          >
            <option value="" disabled>Select loan type</option>
            {loanTypeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="loan-account" className={labelClass}>
            {isPagibig ? "Application No." : "Loan Account Number"} <span className="text-red-600">*</span>
          </label>
          <input id="loan-account" name="loanAccountNumber" required defaultValue={editingLoan?.loanAccountNumber ?? ""} className={inputClass} />
        </div>
        <div>
          <label htmlFor="loan-date" className={labelClass}>Loan Date</label>
          <input
            id="loan-date"
            name="loanDate"
            type="date"
            value={loanDateValue}
            onChange={(event) => setLoanDateValue(event.target.value)}
            className={inputClass}
          />
        </div>
        {isPagibig && (
          <div>
            <label htmlFor="loan-terms" className={labelClass}>Terms (years)</label>
            <select id="loan-terms" name="terms" defaultValue={editingLoan?.terms ?? ""} className={inputClass}>
              <option value="">Not set</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </div>
        )}
        {provider === "SSS" && (
          <div>
            <label htmlFor="loan-start-payment" className={labelClass}>Start of Payment</label>
            <output
              id="loan-start-payment"
              className="flex h-11 w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900"
            >
              {formattedStartOfPayment}
            </output>
          </div>
        )}
        <div>
          <label htmlFor="loan-status" className={labelClass}>Status</label>
          <select
            id="loan-status"
            name="status"
            value={statusValue}
            onChange={(event) => {
              const { value } = event.target;
              if (value === "ACTIVE" || value === "INACTIVE") setStatusValue(value);
            }}
            className={inputClass}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
        <div>
          <label htmlFor="loan-status-reason" className={labelClass}>Reason</label>
          <select
            id="loan-status-reason"
            name="statusReason"
            defaultValue={editingLoan?.statusReason ?? ""}
            disabled={statusValue !== "INACTIVE"}
            className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-100`}
          >
            <option value="">Select reason</option>
            {INACTIVE_LOAN_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
          </select>
        </div>
        {provider === "SSS" && (
          <div className="sm:col-span-2 border-b border-slate-200 pb-2">
            <h3 className="text-sm font-bold text-slate-900">Loan Amounts</h3>
          </div>
        )}
        {provider === "SSS" && editingLoan ? (
          <input type="hidden" name="totalAmount" value={editingLoan.totalAmount} />
        ) : (
          <div>
            <label htmlFor="loan-total" className={labelClass}>Loan Amount (₱)</label>
            <input id="loan-total" name="totalAmount" type="number" min="0.01" step="0.01" defaultValue={editingLoan?.totalAmount ?? ""} className={inputClass} />
          </div>
        )}
        <div>
          <label htmlFor="loan-amortization" className={labelClass}>Monthly Amortization (₱) <span className="text-red-600">*</span></label>
          <input
            id="loan-amortization"
            name="monthlyAmortization"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={monthlyAmortizationValue}
            onChange={(event) => setMonthlyAmortizationValue(event.target.value)}
            className={inputClass}
          />
        </div>
        {provider === "SSS" && (
          <div>
            <label htmlFor="loan-per-cutoff" className={labelClass}>Per Cut-Off (₱)</label>
            <output
              id="loan-per-cutoff"
              className="flex h-11 w-full items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900"
            >
              {perCutoffAmount ? `₱${formatLoanReportMonthlyAmount(perCutoffAmount)}` : "—"}
            </output>
          </div>
        )}
      </div>

      <div className={provider === "SSS"
        ? "sticky bottom-0 z-10 -mx-5 flex justify-end gap-3 border-t border-slate-200 bg-white px-5 py-4"
        : "flex justify-end gap-3 border-t border-slate-200 pt-4"}
      >
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={saving || eligibleEmployees.length === 0 || (lockEmployeeSelection && !selectedEmployee?.biometricNo?.trim())} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60">
          {saving ? "Saving..." : editingLoan ? "Save Changes" : "Add Loan"}
        </button>
      </div>
    </form>
  );
}
