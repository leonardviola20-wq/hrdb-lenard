import { test } from "node:test";
import assert from "node:assert/strict";

import { resolveLoanReportEligibility, resolveLoanReportSelection } from "./loanReportSelection";

const loan = (id: string, employerName: string, employeeId: number | null) => ({
  id,
  employerName,
  employeeId,
});

test("eligible loans are limited to the selected employer and a linked employee", () => {
  const loans = [
    loan("a", "Arya 1", 1),
    loan("b", "Arya 1", null),
    loan("c", "Arya 2", 2),
    loan("d", "", 3),
  ];
  assert.deepEqual(
    resolveLoanReportEligibility(loans, "Arya 1").map((row) => row.id),
    ["a"],
  );
  // With no employer chosen every loan that can post stays eligible.
  assert.deepEqual(
    resolveLoanReportEligibility(loans, "").map((row) => row.id),
    ["a", "c", "d"],
  );
});

test("selected ids resolve to eligible loans only, and stale ids are dropped", () => {
  const loans = [loan("a", "Arya 1", 1), loan("b", "Arya 1", null)];
  const eligible = resolveLoanReportEligibility(loans, "Arya 1");
  const selection = resolveLoanReportSelection(eligible, new Set(["a", "b", "missing"]));
  assert.deepEqual(selection.map((row) => row.id), ["a"]);
  assert.deepEqual(resolveLoanReportSelection(eligible, new Set()).map((row) => row.id), []);
});

test("select-all covers the whole eligible set, not just the filtered rows", () => {
  const loans = [loan("a", "Arya 1", 1), loan("b", "Arya 1", 2), loan("c", "Arya 2", 3)];
  const eligible = resolveLoanReportEligibility(loans, "Arya 1");
  const selection = resolveLoanReportSelection(eligible, new Set(eligible.map((row) => row.id)));
  assert.deepEqual(selection.map((row) => row.id), ["a", "b"]);
});
