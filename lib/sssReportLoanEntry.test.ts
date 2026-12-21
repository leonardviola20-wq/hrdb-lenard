import assert from "node:assert/strict";
import test from "node:test";
import {
  isLoanAccountLinkedToReportEmployee,
  isSssLoanListAccountLinkedToReportEmployee,
  normalizeSssLoanAccountNumber,
  parseSssReportLoanReference,
  sssReportLoanReferenceKey,
} from "./sssReportLoanEntry";

test("allows any saved loan status when the account belongs to the selected employee", () => {
  for (const status of ["ACTIVE", "PAID", "ON_HOLD", "NOT_CONNECTED"]) {
    const loan = { employeeId: 42, status };
    assert.equal(isLoanAccountLinkedToReportEmployee(loan, 42), true);
  }
});

test("rejects missing and unrelated loan accounts", () => {
  assert.equal(isLoanAccountLinkedToReportEmployee(undefined, 42), false);
  assert.equal(isLoanAccountLinkedToReportEmployee({ employeeId: null }, 42), false);
  assert.equal(isLoanAccountLinkedToReportEmployee({ employeeId: 43 }, 42), false);
});

test("parses both saved SSS loan reference types and keeps their keys distinct", () => {
  const legacy = parseSssReportLoanReference({ sssLoanId: 42, loanId: null });
  const loanList = parseSssReportLoanReference({ sssLoanId: null, loanId: "550e8400-e29b-41d4-a716-446655440000" });

  assert.deepEqual(legacy, { source: "SSS_LOAN", id: 42 });
  assert.deepEqual(loanList, { source: "LOAN_LIST", id: "550e8400-e29b-41d4-a716-446655440000" });
  assert.equal(legacy && sssReportLoanReferenceKey(legacy), "sss:42");
  assert.equal(loanList && sssReportLoanReferenceKey(loanList), "loan:550e8400-e29b-41d4-a716-446655440000");
});

test("rejects malformed or ambiguous loan references", () => {
  assert.equal(parseSssReportLoanReference({}), null);
  assert.equal(parseSssReportLoanReference({ sssLoanId: 0 }), null);
  assert.equal(parseSssReportLoanReference({ sssLoanId: "42" }), null);
  assert.equal(parseSssReportLoanReference({ loanId: " loan-id" }), null);
  assert.equal(parseSssReportLoanReference({ sssLoanId: 42, loanId: "loan-id" }), null);
});

test("validates Loan List references against the SSS provider and selected employee", () => {
  assert.equal(isSssLoanListAccountLinkedToReportEmployee({ provider: "SSS", employeeId: 42 }, 42), true);
  assert.equal(isSssLoanListAccountLinkedToReportEmployee({ provider: "PAGIBIG", employeeId: 42 }, 42), false);
  assert.equal(isSssLoanListAccountLinkedToReportEmployee({ provider: "SSS", employeeId: 43 }, 42), false);
  assert.equal(isSssLoanListAccountLinkedToReportEmployee(undefined, 42), false);
});

test("normalizes account numbers for cross-source duplicate checks", () => {
  assert.equal(normalizeSssLoanAccountNumber(" el202605281751016 "), "EL202605281751016");
});
