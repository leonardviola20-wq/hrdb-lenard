import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEmployerPaymentSummary, employerSummaryUrl } from "@/components/payments/employer/employerPaymentSummary";

const row = (id: number, month: number, year: number, amountDue: string, extra: Record<string, unknown> = {}) => ({
  id, applicableMonth: month, applicableYear: year, amountDue, amountPaid: amountDue, payDate: `${year}-${String(month).padStart(2, "0")}-05`, ...extra,
});

describe("payments employer page summary", () => {
  it("keeps the five newest paid records for history", () => {
    const reports = [1, 2, 3, 4, 5, 6].map((month) => row(month, month, 2025, "100.00"));
    const summary = buildEmployerPaymentSummary({ reports }, "sss");
    assert.deepEqual(summary.history.map((item) => item.id), [6, 5, 4, 3, 2]);
    assert.equal(summary.pendingCount, 0);
  });

  it("treats a partial SSS payment as pending but a partial Pag-IBIG payment as paid", () => {
    const partial = row(1, 1, 2026, "1000.00", { amountPaid: "500.00" });
    assert.equal(buildEmployerPaymentSummary({ reports: [partial] }, "sss").pendingCount, 1);
    assert.equal(buildEmployerPaymentSummary({ reports: [partial] }, "pagibig").pendingCount, 0);
  });

  it("splits Pag-IBIG contribution and loan histories and caps each at five", () => {
    const contributions = [1, 2, 3, 4, 5, 6].map((month) =>
      row(month, month, 2026, "100.00", { kind: "CONTRIBUTION" }));
    const loans = [1, 2, 3, 4, 5, 6].map((month) =>
      row(month + 10, month, 2026, "200.00", { kind: "LOAN" }));
    const pendingLoan = row(30, 7, 2026, "200.00", { kind: "LOAN", amountPaid: undefined, payDate: undefined });
    const summary = buildEmployerPaymentSummary({ reports: [...contributions, ...loans, pendingLoan] }, "pagibig");

    assert.deepEqual(summary.history.map((item) => item.id), [6, 5, 4, 3, 2]);
    assert.deepEqual(summary.loanHistory.map((item) => item.id), [16, 15, 14, 13, 12]);
    assert.equal(summary.pendingCount, 0);
    assert.equal(summary.loanPendingCount, 1);
    assert.deepEqual(summary.loanPending.map((item) => item.id), [30]);
  });

  it("uses PhilHealth payment records and caps the pending preview", () => {
    const reports = [1, 2, 3, 4, 5, 6].map((month) => ({ ...row(month, month, 2026, "250.00", { amountPaid: undefined, payDate: undefined }), payment: null }));
    const summary = buildEmployerPaymentSummary({ reports }, "philhealth");
    assert.equal(summary.pendingCount, 6);
    assert.deepEqual(summary.pending.map((item) => item.id), [6, 5, 4, 3, 2]);
    const paid = buildEmployerPaymentSummary({ reports: [{ ...reports[0], payment: { transactionDate: "2026-01-09", amountPaid: "100.00" } }] }, "philhealth");
    assert.equal(paid.history.length, 1);
  });

  it("rejects malformed responses and builds employer-scoped urls", () => {
    assert.throws(() => buildEmployerPaymentSummary({ reports: [{ id: 1 }] }, "sss"));
    assert.throws(() => buildEmployerPaymentSummary({ reports: "no" }, "pagibig"));
    assert.equal(employerSummaryUrl("sss", "12"), "/api/reports/sss?view=summary&employerId=12");
    assert.equal(employerSummaryUrl("philhealth", "12"), "/api/reports/philhealth/reports?view=summary&employerId=12");
  });
});
