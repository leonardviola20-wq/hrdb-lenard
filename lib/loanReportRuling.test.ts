import { test } from "node:test";
import assert from "node:assert/strict";

import type { LoanRow } from "@/app/actions/loans";
import { buildLoanReportRuling, loanReportStartMonth } from "./loanReportRuling";

const loan = (overrides: Partial<LoanRow>): LoanRow => ({
  id: "1",
  provider: "SSS",
  loanType: "S",
  loanAccountNumber: "SL-1",
  loanDate: "2026-01-10",
  terms: "",
  statusReason: "",
  totalAmount: "",
  monthlyAmortization: "1000.00",
  outstandingBalance: "",
  status: "ACTIVE",
  employeeName: "Dela Cruz, Juan P.",
  employeeNameMiddleInitial: "Dela Cruz, Juan P.",
  employeeSssNumber: null,
  employeeId: 1,
  employeeEmployerId: null,
  employerName: "Arya 1",
  ...overrides,
});

test("salary and calamity loans start two months after the loan date, emergency after six", () => {
  assert.equal(loanReportStartMonth(loan({ loanType: "S", loanDate: "2026-01-10" })), "2026-03");
  assert.equal(loanReportStartMonth(loan({ loanType: "C", loanDate: "2026-01-10" })), "2026-03");
  assert.equal(loanReportStartMonth(loan({ loanType: "R", loanDate: "2026-01-10" })), "2026-07");
  // Year rollover.
  assert.equal(loanReportStartMonth(loan({ loanType: "S", loanDate: "2025-12-05" })), "2026-02");
});

test("a loan is excluded before its first amortization month and included from it on", () => {
  const rows = [loan({ loanType: "S", loanDate: "2026-01-10" })];
  const before = buildLoanReportRuling(rows, "Arya 1", 2, 2026);
  assert.equal(before.entries.length, 0);
  assert.equal(before.excluded[0]?.reason, "NOT_DUE");
  assert.equal(before.excluded[0]?.startsOn, "2026-03");

  const first = buildLoanReportRuling(rows, "Arya 1", 3, 2026);
  assert.equal(first.entries.length, 1);
  const later = buildLoanReportRuling(rows, "Arya 1", 9, 2026);
  assert.equal(later.entries.length, 1);
});

test("the saved amount is the full monthly amortization and the cut-off figure is half", () => {
  const result = buildLoanReportRuling([loan({ monthlyAmortization: "1234.50" })], "Arya 1", 3, 2026);
  assert.equal(result.entries[0]?.monthlyAmortization, "1234.50");
  assert.equal(result.entries[0]?.cutoffAmount, "617.25");
  assert.equal(result.monthlyTotal, "1234.50");
  assert.equal(result.cutoffTotal, "617.25");
});

test("entries are grouped by loan type with per-type totals", () => {
  const result = buildLoanReportRuling([
    loan({ id: "1", loanType: "S", monthlyAmortization: "1000.00" }),
    loan({ id: "2", loanType: "S", monthlyAmortization: "500.00", employeeName: "Reyes, Ana B.", employeeNameMiddleInitial: "Reyes, Ana B.", employeeId: 2 }),
    loan({ id: "3", loanType: "C", monthlyAmortization: "200.00", employeeId: 3, employeeName: "Cruz, Lea C.", employeeNameMiddleInitial: "Cruz, Lea C." }),
    loan({ id: "4", loanType: "R", monthlyAmortization: "300.00", loanDate: "2025-01-01", employeeId: 4, employeeName: "Tan, Roy D.", employeeNameMiddleInitial: "Tan, Roy D." }),
  ], "Arya 1", 6, 2026);

  const salary = result.groups.find((group) => group.type === "S");
  assert.equal(salary?.entries.length, 2);
  assert.equal(salary?.monthlyTotal, "1500.00");
  assert.equal(result.groups.find((group) => group.type === "C")?.monthlyTotal, "200.00");
  assert.equal(result.groups.find((group) => group.type === "R")?.monthlyTotal, "300.00");
  assert.equal(result.monthlyTotal, "2000.00");
  assert.equal(result.employeeCount, 4);
});

test("inactive loans are included for now, other employers and unlinked loans are excluded", () => {
  const result = buildLoanReportRuling([
    loan({ id: "1", status: "INACTIVE" }),
    loan({ id: "2", employerName: "Arya 2" }),
    loan({ id: "3", employeeId: null }),
    loan({ id: "4", provider: "PAGIBIG" }),
  ], "Arya 1", 6, 2026);

  assert.deepEqual(result.entries.map((entry) => entry.loanId), ["1"]);
  assert.deepEqual(result.excluded.map((entry) => `${entry.loanId}:${entry.reason}`), [
    "2:OUTSIDE_EMPLOYER",
    "3:NO_EMPLOYEE",
  ]);
});
