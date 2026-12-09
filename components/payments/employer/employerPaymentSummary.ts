import type { PaymentsAgency } from "@/lib/payments";

export type EmployerPaymentRow = {
  id: number;
  applicableMonth: number;
  applicableYear: number;
  amountDue: string;
  amountPaid: string | null;
  payDate: string | null;
  paid: boolean;
  kind?: string;
  manual?: boolean;
};

export type EmployerPaymentSummary = {
  history: EmployerPaymentRow[];
  pending: EmployerPaymentRow[];
  pendingCount: number;
};

const HISTORY_LIMIT = 5;
const PENDING_LIMIT = 5;

const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid payment summary response");
  return value as Record<string, unknown>;
};

const money = (value: unknown): string => {
  if ((typeof value !== "string" && typeof value !== "number") || value === "" || !Number.isFinite(Number(value))) {
    throw new Error("Invalid payment summary amount");
  }
  return String(value);
};

const periodKey = (row: EmployerPaymentRow) => `${row.applicableYear}-${String(row.applicableMonth).padStart(2, "0")}`;

/**
 * Normalises one agency's `view=summary` projection.
 *
 * Paid rules follow each agency's own list: SSS needs the amount paid to cover
 * the amount due; Pag-IBIG needs a saved amount and pay date; PhilHealth counts
 * any saved payment record (partial included).
 */
export function buildEmployerPaymentSummary(value: unknown, agency: PaymentsAgency): EmployerPaymentSummary {
  const data = record(value);
  if (!Array.isArray(data.reports)) throw new Error("Invalid payment summary response");
  const rows: EmployerPaymentRow[] = data.reports.map((item) => {
    const row = record(item);
    const id = Number(row.id);
    const month = Number(row.applicableMonth);
    const year = Number(row.applicableYear);
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year)) {
      throw new Error("Invalid payment summary period");
    }
    const payment = agency === "philhealth" && row.payment != null ? record(row.payment) : null;
    const paidValue = agency === "philhealth" ? payment?.amountPaid : row.amountPaid;
    const date = agency === "philhealth" ? payment?.transactionDate : row.payDate;
    const amountDue = money(row.amountDue);
    const amountPaid = paidValue == null ? null : money(paidValue);
    const payDate = typeof date === "string" && date ? date : null;
    const paid = agency === "sss" ? amountPaid !== null && Number(amountPaid) >= Number(amountDue)
      : agency === "pagibig" ? amountPaid !== null && payDate !== null
        : payment !== null;
    return {
      id,
      applicableMonth: month,
      applicableYear: year,
      amountDue,
      amountPaid,
      payDate,
      paid,
      kind: typeof row.kind === "string" ? row.kind : undefined,
      manual: row.manual === true,
    };
  });

  const pending = rows
    .filter((row) => !row.paid)
    .sort((a, b) => b.applicableYear - a.applicableYear || b.applicableMonth - a.applicableMonth || b.id - a.id);
  // Two reports can cover the same month (SSS contribution + loan): keep both,
  // so the history is capped by count, not by month.
  const history = rows
    .filter((row) => row.paid)
    .sort((a, b) => (b.payDate ?? "").localeCompare(a.payDate ?? "") || periodKey(b).localeCompare(periodKey(a)) || b.id - a.id)
    .slice(0, HISTORY_LIMIT);

  return { history, pending: pending.slice(0, PENDING_LIMIT), pendingCount: pending.length };
}

export function employerSummaryUrl(agency: PaymentsAgency, employerId: string): string {
  const endpoint = agency === "philhealth" ? "/api/reports/philhealth/reports" : `/api/reports/${agency}`;
  return `${endpoint}?view=summary&employerId=${encodeURIComponent(employerId)}`;
}
