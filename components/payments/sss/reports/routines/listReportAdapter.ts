import type { ContributionReport } from "@/components/payments/contributions/types";
import type { PaymentFormState, Report, SavedEntry } from "../shared/types";

/** Routine: adapt a Contribution / SSS list row into the saved-report shape used by report dialogs. */
export function contributionReportAsReport(report: ContributionReport): Report {
  const entries: SavedEntry[] = report.entries.map((entry) => ({
    id: entry.id,
    employeeId: 0,
    employeeCode: entry.employeeCode ?? "",
    employeeName: entry.employeeName,
    employeeSssNumber: entry.employeeSssNumber ?? null,
    monthlySalaryCredit: null,
    loanAmount: entry.amount ?? "0",
    salaryRange: null,
    employeeSs: entry.employeeSs ?? "0",
    employerSs: entry.employerSs ?? "0",
    employeeMpf: entry.employeeMpf ?? "0",
    employerMpf: entry.employerMpf ?? "0",
    ec: entry.ec ?? "0",
    totalAmount: entry.totalAmount ?? "0",
  }));
  return {
    id: report.id,
    kind: "CONTRIBUTION",
    employerId: 0,
    employerName: report.employerName,
    employerAddress: report.employerAddress ?? null,
    employerSssNumber: report.employerSssNumber ?? null,
    prn: report.prn ?? "",
    applicableMonth: report.applicableMonth,
    applicableYear: report.applicableYear,
    amountDue: report.amountDue,
    amountPaid: report.amountPaid ?? null,
    paymentType: report.paymentType ?? null,
    payDate: report.payDate ?? null,
    sssBranch: report.sssBranch ?? null,
    transactionReference: report.transactionReference ?? null,
    createdAt: "",
    createdBy: null,
    creator: null,
    entries,
  };
}

/** Routine: seed the Record Payment form from the report (or the report's amount due). */
export function paymentFormForReport(report: ContributionReport): PaymentFormState {
  return {
    amountPaid: paymentAmountForReport(report),
    paymentType: report.paymentType ?? "",
    payDate: report.payDate ? report.payDate.slice(0, 10) : "",
    sssBranch: report.sssBranch ?? "",
    transactionReference: report.transactionReference ?? "",
  };
}

/** Routine: Amount Paid default — the unformatted amount due until a payment is recorded. */
export function paymentAmountForReport(report: ContributionReport): string {
  if (report.amountPaid !== null && report.amountPaid !== undefined && report.amountPaid !== "") return String(report.amountPaid);
  const amountDue = Number(report.amountDue);
  return Number.isFinite(amountDue) ? amountDue.toFixed(2) : "";
}
