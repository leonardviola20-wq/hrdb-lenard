import assert from "node:assert/strict";
import test from "node:test";
import type { LoanRow } from "@/app/actions/loans";
import { mapLegacySssLoanToRow, mergeSssLoanSources } from "@/lib/sssLegacyLoanList";

const row = (id: string, loanAccountNumber: string, source: LoanRow["source"] = "LOAN_LIST"): LoanRow => ({
  id,
  provider: "SSS",
  source,
  loanType: "S",
  loanAccountNumber,
  loanDate: "2026-03-01",
  terms: "",
  statusReason: "",
  totalAmount: "",
  monthlyAmortization: "1000.00",
  outstandingBalance: "",
  status: "ACTIVE",
  employeeName: "Reyes, Ava",
  employeeNameMiddleInitial: "Reyes, Ava",
  employeeSssNumber: "01-0100001-4",
  employeeId: 1,
  employeeEmployerId: 2,
  employerName: "Arya 1",
});

test("maps legacy SSS loans to source-tagged employee loan rows", () => {
  const mapped = mapLegacySssLoanToRow({
    id: 66,
    loanType: "S",
    loanAccountNumber: "SL202609213517522",
    loanDate: "2026-09-21",
    loanAmount: "24000.00",
    monthlyAmortization: "1000.00",
    status: "PAID",
    statusReason: "Fully paid",
    employee: {
      id: 1,
      name: "Reyes, Ava Maria",
      nameMiddleInitial: "Reyes, Ava M.",
      sssNumber: "01-0100001-4",
      biometricNumber: "BIO-001",
      employerId: 2,
      employerName: "Arya 1",
      employerSssNumber: "123456789",
      employerAddress: "10 Arya Street",
    },
  });

  assert.equal(mapped.id, "legacy-sss-66");
  assert.equal(mapped.legacySssLoanId, 66);
  assert.equal(mapped.source, "LEGACY_SSS_LOAN");
  assert.equal(mapped.status, "INACTIVE");
  assert.equal(mapped.loanType, "Salary");
  assert.equal(mapped.totalAmount, "24000.00");
  assert.equal(mapped.employeeNameMiddleInitial, "Reyes, Ava M.");
  assert.equal(mapped.outstandingBalance, "");
});

test("prefers Loan List rows and excludes blank or duplicate legacy account numbers", () => {
  const loanListRow = row("loan-list-1", " EL202605281751016 ");
  const legacyDuplicate = row("legacy-1", "el202605281751016", "LEGACY_SSS_LOAN");
  const legacyUnique = row("legacy-2", "SL202609213517522", "LEGACY_SSS_LOAN");
  const legacyBlank = row("legacy-3", "  ", "LEGACY_SSS_LOAN");

  const merged = mergeSssLoanSources(
    [loanListRow],
    [legacyDuplicate, legacyUnique, legacyBlank],
  );

  assert.deepEqual(merged.map((loan) => loan.id), ["loan-list-1", "legacy-2"]);
});
