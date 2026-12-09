/**
 * Adapters that turn the Loans List page data (`LoanRow` from `@/app/actions/loans` — the same
 * rows `/loans/sss` renders) into the SSS report entry shapes.
 *
 * The Loans List is the single reference for loan accounts in the SSS payment and report flows,
 * so the "View Loans List" pop-up, the Generate Loan Report Add Entry picker and report edits
 * all read from it instead of re-deriving loans from report APIs.
 */
import type { LoanRow } from "@/app/actions/loans";
import type { DraftEntry, SavedEntry } from "@/components/sss/reports/shared/types";

/** Loans List rows that can be posted into an SSS report (SSS provider with a linked employee). */
export function reportableLoanRows(loans: readonly LoanRow[], provider: "SSS" | "PAGIBIG" = "SSS"): LoanRow[] {
  return loans.filter((loan) => loan.provider === provider && loan.employeeId !== null);
}

function employeeLabel(loan: LoanRow) {
  return loan.employeeNameMiddleInitial || loan.employeeName;
}

/**
 * The saved SSS loan id for a Loans List row. Loan entries are only accepted by the report
 * APIs when they reference a real loan account linked to the employee, so this must be the
 * loan's own id (null only for a detached/legacy row, which then cannot be posted).
 */
export function loanRowSssLoanId(loan: LoanRow): number | null {
  const id = Number(loan.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** A saved loan as an unreported entry (Loan Amount starts blank and is filled in the report). */
export function loanRowAsDraftEntry(loan: LoanRow): DraftEntry {
  return {
    employeeId: loan.employeeId ?? 0,
    employeeCode: String(loan.employeeId ?? ""),
    employeeName: employeeLabel(loan),
    employeeSssNumber: loan.employeeSssNumber,
    employeeEmployerId: null,
    employeeEmployerName: loan.employerName || null,
    sssLoanId: loanRowSssLoanId(loan),
    loanAccountNumber: loan.loanAccountNumber,
    monthlySalaryCredit: null,
    loanAmount: "",
  };
}

/** A saved loan as a saved report entry, for viewing a report or copying a previous month. */
export function loanRowAsSavedEntry(loan: LoanRow, index: number): SavedEntry {
  const amount = loan.monthlyAmortization || "0.00";
  return {
    id: -(index + 1),
    employeeId: loan.employeeId ?? 0,
    employeeCode: String(loan.employeeId ?? ""),
    employeeName: employeeLabel(loan),
    employeeSssNumber: loan.employeeSssNumber,
    employeeEmployerId: null,
    employeeEmployerName: loan.employerName || null,
    sssLoanId: loanRowSssLoanId(loan),
    loanAccountNumber: loan.loanAccountNumber,
    monthlySalaryCredit: null,
    loanAmount: amount,
    salaryRange: null,
    employeeSs: "0",
    employerSs: "0",
    employeeMpf: "0",
    employerMpf: "0",
    ec: "0",
    totalAmount: amount,
  };
}
