import assert from "node:assert/strict";
import test from "node:test";
import { INACTIVE_LOAN_REASONS, isInactiveLoanReason } from "./loanStatusReason";

test("supports Hold alongside the existing inactive loan reasons", () => {
  assert.deepEqual(INACTIVE_LOAN_REASONS, ["Fully Paid", "Closed", "Hold"]);
  for (const reason of INACTIVE_LOAN_REASONS) {
    assert.equal(isInactiveLoanReason(reason), true);
  }
  assert.equal(isInactiveLoanReason(""), false);
  assert.equal(isInactiveLoanReason("Unknown"), false);
});
