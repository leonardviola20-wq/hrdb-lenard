export type SssReportPaymentStatus = {
  amountDue: string;
  amountPaid: string | null;
  payDate: string | Date | null;
};

function amountToCents(value: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const wholeCents = Number(match[1]) * 100;
  const fractionCents = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = wholeCents + fractionCents;
  return Number.isSafeInteger(cents) ? cents : null;
}

function hasPayDate(value: string | Date | null): boolean {
  if (value instanceof Date) return !Number.isNaN(value.getTime());
  return typeof value === "string" && value.trim().length > 0 && !Number.isNaN(Date.parse(value));
}

export function isSssReportPaid(report: SssReportPaymentStatus): boolean {
  if (report.amountPaid === null) return false;
  const amountDueCents = amountToCents(report.amountDue);
  const amountPaidCents = amountToCents(report.amountPaid);
  return amountDueCents !== null && amountPaidCents !== null && amountPaidCents >= amountDueCents;
}

export function isSssReportPaidAndPosted(report: SssReportPaymentStatus): boolean {
  return isSssReportPaid(report) && hasPayDate(report.payDate);
}

export function hasSssReportRecordedPayment(report: SssReportPaymentStatus): boolean {
  return Boolean(report.amountPaid?.trim()) || hasPayDate(report.payDate);
}
