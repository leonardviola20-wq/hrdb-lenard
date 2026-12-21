export type SssReportLoanReference =
  | { source: "SSS_LOAN"; id: number }
  | { source: "LOAN_LIST"; id: string };

type LoanReferenceInput = {
  sssLoanId?: unknown;
  loanId?: unknown;
};

export function hasSssReportLoanReference(entry: LoanReferenceInput) {
  return entry.sssLoanId !== undefined && entry.sssLoanId !== null
    || entry.loanId !== undefined && entry.loanId !== null;
}

export function parseSssReportLoanReference(entry: LoanReferenceInput): SssReportLoanReference | null {
  const hasSssLoanId = entry.sssLoanId !== undefined && entry.sssLoanId !== null;
  const hasLoanId = entry.loanId !== undefined && entry.loanId !== null;
  if (hasSssLoanId === hasLoanId) return null;

  if (hasSssLoanId && Number.isSafeInteger(entry.sssLoanId) && Number(entry.sssLoanId) > 0) {
    return { source: "SSS_LOAN", id: Number(entry.sssLoanId) };
  }
  if (hasLoanId && typeof entry.loanId === "string" && entry.loanId.length > 0
    && entry.loanId.length <= 128 && entry.loanId.trim() === entry.loanId) {
    return { source: "LOAN_LIST", id: entry.loanId };
  }
  return null;
}

export function sssReportLoanReferenceKey(reference: SssReportLoanReference) {
  return reference.source === "SSS_LOAN" ? `sss:${reference.id}` : `loan:${reference.id}`;
}

export function sssReportLoanEntryReferenceKey(entry: LoanReferenceInput) {
  const reference = parseSssReportLoanReference(entry);
  return reference ? sssReportLoanReferenceKey(reference) : null;
}

export function normalizeSssLoanAccountNumber(value: string) {
  return value.trim().toUpperCase();
}

export function isLoanAccountLinkedToReportEmployee<T extends { employeeId: number | null }>(
  loan: T | undefined,
  employeeId: number,
): loan is T & { employeeId: number } {
  return loan?.employeeId === employeeId;
}

export function isSssLoanListAccountLinkedToReportEmployee<
  T extends { employeeId: number | null; provider: string },
>(loan: T | undefined, employeeId: number): loan is T & { employeeId: number; provider: "SSS" } {
  return loan?.provider === "SSS" && loan.employeeId === employeeId;
}
