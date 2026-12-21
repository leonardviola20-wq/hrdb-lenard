import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPaymentDate, isPaymentPaid, matchesPaymentStatus, paginate, paymentStatusLabel } from "./paymentsFilters";

describe("payments status filters", () => {
  const paid = { amountDue: "1000.00", amountPaid: "1000.00", payDate: "2026-02-01" };
  const partial = { amountDue: "1000.00", amountPaid: "400.00", payDate: "2026-02-01" };
  const pending = { amountDue: "1000.00", amountPaid: null, payDate: null };
  const draft = { amountDue: "1000.00", amountPaid: null, payDate: null, status: "DRAFT" as const };

  it("treats only a full amount as paid", () => {
    assert.equal(isPaymentPaid(paid), true);
    assert.equal(isPaymentPaid(partial), false);
    assert.equal(isPaymentPaid(pending), false);
  });

  it("filters by status", () => {
    assert.equal(matchesPaymentStatus(paid, "ALL"), true);
    assert.equal(matchesPaymentStatus(paid, "PAID"), true);
    assert.equal(matchesPaymentStatus(partial, "PAID"), false);
    assert.equal(matchesPaymentStatus(partial, "UNPAID"), true);
    assert.equal(matchesPaymentStatus(pending, "UNPAID"), true);
  });

  it("labels pending, partial, and paid payments", () => {
    assert.equal(paymentStatusLabel(pending).label, "Pending");
    assert.equal(paymentStatusLabel(partial).label, "Partial");
    assert.equal(paymentStatusLabel(paid).label, "Paid");
  });

  it("treats saved drafts as a status of their own", () => {
    assert.equal(isPaymentPaid(draft), false);
    assert.equal(matchesPaymentStatus(draft, "ALL"), true);
    assert.equal(matchesPaymentStatus(draft, "PAID"), false);
    assert.equal(matchesPaymentStatus(draft, "UNPAID"), false);
    assert.equal(paymentStatusLabel(draft).label, "Draft");
    assert.equal(paymentStatusLabel(draft).tone, "draft");
  });

  it("pages eight rows at a time and clamps the page", () => {
    const rows = Array.from({ length: 18 }, (_, index) => index);
    assert.deepEqual(paginate(rows, 1).items.length, 8);
    assert.deepEqual(paginate(rows, 3), { items: [16, 17], page: 3, pageCount: 3, total: 18 });
    assert.equal(paginate(rows, 99).page, 3);
    assert.equal(paginate([], 1).pageCount, 1);
  });

  it("formats pay dates as MM/DD/YYYY", () => {
    assert.equal(formatPaymentDate("2026-09-29"), "09/29/2026");
    assert.equal(formatPaymentDate("2026-01-05T00:00:00.000Z"), "01/05/2026");
    assert.equal(formatPaymentDate(null), "—");
    assert.equal(formatPaymentDate("not-a-date"), "—");
  });
});
