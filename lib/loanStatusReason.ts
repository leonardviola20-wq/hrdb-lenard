export const INACTIVE_LOAN_REASONS = ["Fully Paid", "Closed", "Hold"] as const;

export type InactiveLoanReason = (typeof INACTIVE_LOAN_REASONS)[number];

export function isInactiveLoanReason(value: unknown): value is InactiveLoanReason {
  return typeof value === "string" && INACTIVE_LOAN_REASONS.some((reason) => reason === value);
}
