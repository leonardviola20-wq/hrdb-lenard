import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hasSssReportRecordedPayment,
  isSssReportPaid,
  isSssReportPaidAndPosted,
} from "./sssReportPaymentStatus";

describe("SSS report payment status", () => {
  const paid = { amountDue: "1000.00", amountPaid: "1000.00", payDate: "2026-02-01" };

  it("uses cent-accurate amounts to identify full payment", () => {
    assert.equal(isSssReportPaid(paid), true);
    assert.equal(isSssReportPaid({ ...paid, amountPaid: "999.99" }), false);
    assert.equal(isSssReportPaid({ ...paid, amountPaid: "1000.01" }), true);
    assert.equal(isSssReportPaid({ ...paid, amountPaid: "1e3" }), false);
  });

  it("requires a full payment and a valid pay date before report editing", () => {
    assert.equal(isSssReportPaidAndPosted(paid), true);
    assert.equal(isSssReportPaidAndPosted({ ...paid, amountPaid: "900.00" }), false);
    assert.equal(isSssReportPaidAndPosted({ ...paid, payDate: null }), false);
    assert.equal(isSssReportPaidAndPosted({ ...paid, payDate: "not-a-date" }), false);
  });

  it("recognizes any existing payment data so Add Payment cannot duplicate it", () => {
    assert.equal(hasSssReportRecordedPayment(paid), true);
    assert.equal(hasSssReportRecordedPayment({ ...paid, amountPaid: "200.00" }), true);
    assert.equal(hasSssReportRecordedPayment({ ...paid, amountPaid: null, payDate: "2026-02-01" }), true);
    assert.equal(hasSssReportRecordedPayment({ amountDue: "1000.00", amountPaid: null, payDate: null }), false);
  });
});
