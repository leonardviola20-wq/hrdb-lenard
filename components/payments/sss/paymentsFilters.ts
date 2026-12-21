import { monthNames } from "@/components/sss/reports/shared/format";

export type PaymentStatusFilter = "ALL" | "DRAFT" | "PAID" | "UNPAID";

export type StatusFilterablePayment = {
  amountDue: string;
  amountPaid: string | null;
  payDate: string | null;
  /** Absent means a finalized report (older callers); `DRAFT` is an in-progress report. */
  status?: "DRAFT" | "REPORT";
};

/** True when the payment has been fully recorded (amount paid covers the amount due). */
export function isPaymentPaid(row: StatusFilterablePayment): boolean {
  if (row.status === "DRAFT") return false;
  if (!row.amountPaid) return false;
  return Number(row.amountPaid) >= Number(row.amountDue);
}

export function matchesPaymentStatus(row: StatusFilterablePayment, status: PaymentStatusFilter): boolean {
  if (status === "ALL") return true;
  if (status === "DRAFT") return row.status === "DRAFT";
  // Drafts are never paid, so they must not leak into either paid bucket.
  if (row.status === "DRAFT") return false;
  const paid = isPaymentPaid(row);
  return status === "PAID" ? paid : !paid;
}

export function paymentStatusLabel(row: StatusFilterablePayment): { label: string; tone: "draft" | "paid" | "partial" | "pending" } {
  if (row.status === "DRAFT") return { label: "Draft", tone: "draft" };
  if (!row.amountPaid) return { label: "Pending", tone: "pending" };
  return isPaymentPaid(row) ? { label: "Paid", tone: "paid" } : { label: "Partial", tone: "partial" };
}

export const PAYMENT_STATUS_TONE_CLASS: Record<"draft" | "paid" | "partial" | "pending", string> = {
  draft: "bg-violet-100 text-violet-900",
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

/** Applicable period label, e.g. `DEC 2026`. */
export function formatPeriod(month: number, year: number): string {
  return `${monthNames[month - 1]?.slice(0, 3).toUpperCase() ?? ""} ${year}`;
}

/** Title-case applicable period for compact mobile payment rows, e.g. `Oct 2026`. */
export function formatPeriodShort(month: number, year: number): string {
  return `${monthNames[month - 1]?.slice(0, 3) ?? ""} ${year}`;
}
