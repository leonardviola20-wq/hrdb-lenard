export type PaymentStatusFilter = "ALL" | "PAID" | "UNPAID";

export type StatusFilterablePayment = { amountDue: string; amountPaid: string | null; payDate: string | null };

/** True when the payment has been fully recorded (amount paid covers the amount due). */
export function isPaymentPaid(row: StatusFilterablePayment): boolean {
  if (!row.amountPaid) return false;
  return Number(row.amountPaid) >= Number(row.amountDue);
}

export function matchesPaymentStatus(row: StatusFilterablePayment, status: PaymentStatusFilter): boolean {
  if (status === "ALL") return true;
  const paid = isPaymentPaid(row);
  return status === "PAID" ? paid : !paid;
}

export function paymentStatusLabel(row: StatusFilterablePayment): { label: string; tone: "paid" | "partial" | "pending" } {
  if (!row.amountPaid) return { label: "Pending", tone: "pending" };
  return isPaymentPaid(row) ? { label: "Paid", tone: "paid" } : { label: "Partial", tone: "partial" };
}

export const PAYMENT_STATUS_TONE_CLASS: Record<"paid" | "partial" | "pending", string> = {
  paid: "bg-emerald-100 text-emerald-800",
  partial: "bg-amber-100 text-amber-800",
  pending: "bg-amber-100 text-amber-800",
};

export function paginate<T>(items: T[], page: number, pageSize = 8): { items: T[]; page: number; pageCount: number; total: number } {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: current, pageCount, total };
}

/** Formats an ISO date (or date-time) as MM/DD/YYYY; `—` when missing or invalid. */
export function formatPaymentDate(value: string | null): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return "—";
  const [, year, month, day] = match;
  return `${month}/${day}/${year}`;
}
