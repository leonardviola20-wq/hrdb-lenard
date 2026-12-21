import assert from "node:assert/strict";
import test from "node:test";
import { toSssLoanTypeCode } from "./sssLoanTypes";

test("SSS loan form labels and stored codes normalize to the corresponding type", () => {
  assert.equal(toSssLoanTypeCode("Salary"), "S");
  assert.equal(toSssLoanTypeCode("Calamity"), "C");
  assert.equal(toSssLoanTypeCode("Emergency"), "R");
  assert.equal(toSssLoanTypeCode("R"), "R");
  assert.equal(toSssLoanTypeCode("MPL"), null);
});
