import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { EmployeeEntryPicker } from "./EmployeeEntryPicker";
import type { ReportableLoanAccount } from "./types";

const loanAccount: ReportableLoanAccount = {
  key: "loan:550e8400-e29b-41d4-a716-446655440000",
  loanId: "550e8400-e29b-41d4-a716-446655440000",
  sssLoanId: null,
  employeeId: 16,
  employeeCode: "E-16",
  employeeName: "Employee, Test",
  employeeSssNumber: "1234567890",
  employeeEmployerId: 2,
  employeeEmployerName: "Example Employer",
  loanAccountNumber: "EL202605281751016",
  loanType: "S",
  loanDate: "2026-05-28",
  loanAmount: "25000.00",
  monthlyAmortization: "1250.00",
  monthlyPayment: "1250.00",
  status: "ACTIVE",
};
const inactiveLoanAccount: ReportableLoanAccount = {
  ...loanAccount,
  key: "sss:17",
  loanId: null,
  sssLoanId: 17,
  loanAccountNumber: "SL-INACTIVE-17",
  loanType: "R",
  status: "INACTIVE",
};

function LoanPickerHarness({ onAddSelected = () => {} }: { onAddSelected?: (loanKeys?: string[]) => void }) {
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);
  return (
    <EmployeeEntryPicker
      kind="LOAN"
      onClose={() => {}}
      employeeSssSearch=""
      setEmployeeSssSearch={() => {}}
      loanEntrySearch=""
      setLoanEntrySearch={() => {}}
      filteredContributionEmployees={[]}
      chosenEmployeeIds={new Set()}
      selectedEmployeeId=""
      selectEmployeeForContribution={() => {}}
      selectedContributionEmployee={null}
      employeeDropdownOpen={false}
      setEmployeeDropdownOpen={() => {}}
      loadingEmployerEmployees={false}
      selectedMsc=""
      setSelectedMsc={() => {}}
      setRangePickerTarget={() => {}}
      availableLoanEntries={[loanAccount, inactiveLoanAccount]}
      loadingLoans={false}
      selectedLoanIds={selectedLoanIds}
      setSelectedLoanIds={setSelectedLoanIds}
      addSelected={onAddSelected}
    />
  );
}

describe("EmployeeEntryPicker Loan List accounts", () => {
  it("shows and selects a Loan List account by its account number", () => {
    render(<LoanPickerHarness />);

    expect(screen.getByText("S", { exact: true })).toHaveAttribute("title", "Salary Loan (S)");
    const activeOnlyCheckbox = screen.getByRole("checkbox", { name: "Show active only" });
    expect(activeOnlyCheckbox).toBeChecked();
    expect(screen.queryByRole("checkbox", { name: /SL-INACTIVE-17/ })).not.toBeInTheDocument();
    fireEvent.click(activeOnlyCheckbox);

    const accountCheckbox = screen.getByRole("checkbox", { name: /EL202605281751016/ });
    expect(accountCheckbox).toHaveClass("hidden", "sm:block");
    const activeRow = accountCheckbox.closest("label");
    const inactiveCheckbox = screen.getByRole("checkbox", { name: /SL-INACTIVE-17/ });
    const inactiveRow = inactiveCheckbox.closest("label");
    if (!activeRow || !inactiveRow) throw new Error("Loan account rows were not rendered");
    expect(activeRow).toHaveClass("bg-emerald-50");
    expect(inactiveRow).toHaveClass("bg-amber-50");

    fireEvent.click(accountCheckbox);

    expect(accountCheckbox).toBeChecked();
    expect(activeRow).toHaveClass("bg-blue-50");
  });

  it("adds a loan directly from its mobile row button", () => {
    const onAddSelected = vi.fn<(loanKeys?: string[]) => void>();
    render(<LoanPickerHarness onAddSelected={onAddSelected} />);

    const accountButton = screen.getByRole("button", { name: /EL202605281751016/ });
    expect(accountButton.parentElement).toHaveClass("sm:hidden");

    fireEvent.click(accountButton);

    expect(onAddSelected).toHaveBeenCalledWith([loanAccount.key]);
  });

  it("filters inactive accounts when Show active only is checked", () => {
    render(<LoanPickerHarness />);

    const activeOnlyCheckbox = screen.getByRole("checkbox", { name: "Show active only" });
    expect(activeOnlyCheckbox).toBeChecked();
    expect(screen.queryByRole("button", { name: /SL-INACTIVE-17/ })).not.toBeInTheDocument();
    fireEvent.click(activeOnlyCheckbox);

    expect(activeOnlyCheckbox).not.toBeChecked();
    expect(screen.getByRole("button", { name: /SL-INACTIVE-17/ })).toBeInTheDocument();

    fireEvent.click(activeOnlyCheckbox);

    expect(activeOnlyCheckbox).toBeChecked();
    expect(screen.queryByRole("button", { name: /SL-INACTIVE-17/ })).not.toBeInTheDocument();
  });
});
