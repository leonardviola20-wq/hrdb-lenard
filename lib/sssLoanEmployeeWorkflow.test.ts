import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT,
  getSssLoanListEmployeeCreateHref,
  getSssLoanListHref,
  getSssLoanListAddEmployeeHref,
  getSssLoanListReturnContext,
  isSssLoanListEmployeeCreateReturn,
} from "./sssLoanEmployeeWorkflow";

test("recognizes only the SSS loan employee-create return marker", () => {
  assert.equal(isSssLoanListEmployeeCreateReturn("sssLoanList"), true);
  assert.equal(isSssLoanListEmployeeCreateReturn("other"), false);
  assert.equal(isSssLoanListEmployeeCreateReturn("https://example.com"), false);
  assert.equal(isSssLoanListEmployeeCreateReturn(["sssLoanList"]), false);
});

test("builds a return URL only for a valid employee id", () => {
  assert.equal(getSssLoanListAddEmployeeHref(42), "/payments/loans/sss-list?addEmployeeId=42");
  assert.equal(getSssLoanListAddEmployeeHref(0), null);
  assert.equal(getSssLoanListAddEmployeeHref(Number.NaN), null);
});

test("validates and carries the originating Payments tab through the loan-list flow", () => {
  const contributionContext = { employerId: "7", kind: "CONTRIBUTION" as const };

  assert.deepEqual(DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT, { employerId: "2", kind: "LOAN" });
  assert.deepEqual(getSssLoanListReturnContext("7", "CONTRIBUTION"), contributionContext);
  assert.equal(getSssLoanListReturnContext("0", "LOAN"), null);
  assert.equal(getSssLoanListReturnContext("7", "OTHER"), null);
  assert.equal(getSssLoanListHref(contributionContext), "/payments/loans/sss-list?employerId=7&kind=CONTRIBUTION");
  assert.equal(
    getSssLoanListEmployeeCreateHref(contributionContext),
    "/employees/new?returnTo=sssLoanList&employerId=7&kind=CONTRIBUTION",
  );
  assert.equal(
    getSssLoanListAddEmployeeHref(42, contributionContext),
    "/payments/loans/sss-list?addEmployeeId=42&employerId=7&kind=CONTRIBUTION",
  );
});
