import type { ContributionReport } from "@/components/contribution-provider/types";
import type { Report } from "@/components/sss/reports/shared/types";
import type { SssPaymentsRow } from "./useSssPaymentsData";

/** Maps an API-normalized SSS payments row back to the saved-report shape used by the report dialogs. */
export function rowAsReport(row: SssPaymentsRow): Report {
  return {
    id: row.id,
    kind: row.kind,
    employerId: 0,
    employerName: row.employerName,
    employerAddress: row.employerAddress,
    employerSssNumber: row.employerSssNumber,
    prn: row.prn,
    applicableMonth: row.applicableMonth,
    applicableYear: row.applicableYear,
    amountDue: row.amountDue,
    amountPaid: row.amountPaid,
    paymentType: row.paymentType,
    payDate: row.payDate,
    sssBranch: row.sssBranch,
    transactionReference: row.transactionReference,
    createdAt: "",
    createdBy: null,
    creator: null,
    entries: row.entries,
  };
}

/** Maps a saved report into the Contribution-list shape used by the shared Record Payment dialog. */
export function rowAsContributionReport(row: Report): ContributionReport {
  return {
    id: row.id,
    employerName: row.employerName,
    employerAddress: row.employerAddress,
    employerSssNumber: row.employerSssNumber,
    sssBranch: row.sssBranch,
    prn: row.prn,
    kind: row.kind,
    applicableMonth: row.applicableMonth,
    applicableYear: row.applicableYear,
    amountDue: row.amountDue,
    amountPaid: row.amountPaid,
    payDate: row.payDate,
    paymentType: row.paymentType,
    transactionReference: row.transactionReference,
    entries: row.entries.map((entry) => ({
      id: entry.id,
      employeeName: entry.employeeName,
      employeeCode: entry.employeeCode,
      employeeSssNumber: entry.employeeSssNumber,
      totalAmount: entry.totalAmount,
      employeeSs: entry.employeeSs,
      employerSs: entry.employerSs,
      employeeMpf: entry.employeeMpf,
      employerMpf: entry.employerMpf,
      ec: entry.ec,
    })),
  };
}
