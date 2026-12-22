import type { ContributionReport } from "@/components/payments/contributions/types";
import type { Report, SssReportDraft } from "@/components/payments/sss/reports/shared/types";
import type { SssPaymentsRow } from "./useSssPaymentsData";

/**
 * Maps a saved draft to a list row so drafts and finalized reports share one list card.
 * Drafts never carry payment details; those are recorded only after the report is saved.
 */
export function draftAsRow(
  draft: SssReportDraft,
  employer: { name: string; shortAddress: string | null; longAddress: string | null; sss: string | null } | null,
): SssPaymentsRow {
  return {
    id: draft.id,
    kind: draft.kind,
    status: "DRAFT",
    employerName: employer?.name ?? "",
    employerAddress: employer ? employer.longAddress || employer.shortAddress : null,
    employerSssNumber: employer?.sss ?? null,
    prn: draft.prn,
    applicableMonth: draft.applicableMonth,
    applicableYear: draft.applicableYear,
    amountDue: draft.amountDue || "0",
    amountPaid: null,
    paymentType: null,
    payDate: null,
    sssBranch: null,
    transactionReference: null,
    employeeCount: draft.entries.length,
    // Draft entries are form rows; the list rows carry the same shape as saved-report entries.
    entries: draft.entries as unknown as SssPaymentsRow["entries"],
  };
}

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

/** Maps a saved draft to the saved-report shape so the report editor can open it pre-filled. */
export function draftAsReport(row: SssPaymentsRow): Report {
  return rowAsReport(row);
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
