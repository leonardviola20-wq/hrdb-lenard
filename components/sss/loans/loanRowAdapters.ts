/**
 * Adapters that turn Loans Monitoring data (`LoanRow` from `@/app/actions/loans`) into SSS
 * report entry shapes.
 *
 * The Loans List uses UUID ids, so report entries keep that id separately from the legacy
 * numeric SssLoan reference instead of attempting to coerce it.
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
 * The saved Loan List id for a row. Loan entries are only accepted when the record belongs
 * to the selected employee and uses the SSS provider.
 */
export function loanRowLoanId(loan: LoanRow): string | null {
  return loan.id.trim() || null;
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
    sssLoanId: null,
    loanId: loanRowLoanId(loan),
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
    sssLoanId: null,
    loanId: loanRowLoanId(loan),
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
