export const LOAN_ELIGIBLE_EMPLOYEE_STATUSES = ["Regular", "Contractual", "Trainee", "Leave"] as const;

export function isLoanEmployeeEligibleForProvider(
  status: string | null,
  provider: "SSS" | "PAGIBIG",
): boolean {
  return provider === "SSS"
    || LOAN_ELIGIBLE_EMPLOYEE_STATUSES.some((eligibleStatus) => eligibleStatus === status);
}
