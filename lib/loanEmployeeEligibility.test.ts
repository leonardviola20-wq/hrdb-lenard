import assert from "node:assert/strict";
import test from "node:test";
import {
  LOAN_ELIGIBLE_EMPLOYEE_STATUSES,
  isLoanEmployeeEligibleForProvider,
} from "./loanEmployeeEligibility";

test("SSS loan creation permits employees of any 201 File status", () => {
  for (const status of ["Inactive", "Resigned", "Retired", "Unknown", null]) {
    assert.equal(isLoanEmployeeEligibleForProvider(status, "SSS"), true);
  }
});

test("Pag-IBIG loan creation retains its existing eligible employee statuses", () => {
  for (const status of LOAN_ELIGIBLE_EMPLOYEE_STATUSES) {
    assert.equal(isLoanEmployeeEligibleForProvider(status, "PAGIBIG"), true);
  }
  assert.equal(isLoanEmployeeEligibleForProvider("Resigned", "PAGIBIG"), false);
  assert.equal(isLoanEmployeeEligibleForProvider(null, "PAGIBIG"), false);
});
