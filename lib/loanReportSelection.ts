/**
 * Generate Loan Report eligibility rules, shared by the report panel state hook and its tests.
 *
 * A report is generated for one employer. Only loans that belong to that employer and are
 * linked to an employee can be posted into the report snapshot; loans without a linked
 * employee (or for another employer) are never selectable, so a selection can never point
 * at a loan the save API will reject.
 */

export type LoanReportCandidate = {
  id: string;
  employerName: string;
  employeeId: number | null;
};

/** Loans that can post into a report for `employerName` (all linked loans when no employer is chosen). */
export function resolveLoanReportEligibility<T extends LoanReportCandidate>(
  loans: readonly T[],
  employerName: string,
): T[] {
  const expected = employerName.trim();
  return loans.filter((loan) => loan.employeeId !== null && (!expected || loan.employerName === expected));
}

/** Selected loans that still exist and are eligible; stale ids are dropped silently. */
export function resolveLoanReportSelection<T extends LoanReportCandidate>(
  eligible: readonly T[],
  selected: ReadonlySet<string>,
): T[] {
  return eligible.filter((loan) => selected.has(loan.id));
}
