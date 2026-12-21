import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLoan, updateLoan } from "@/app/actions/loans";
import LoanDetailsForm from "./LoanDetailsForm";

vi.mock("@/app/actions/loans", () => ({
  createLoan: vi.fn(),
  updateLoan: vi.fn(),
}));

const employee = {
  id: 42,
  fullName: "Ava Reyes",
  biometricNo: "BIO-0042",
  sssNumber: "12-3456789-0",
};

beforeEach(() => {
  vi.mocked(createLoan).mockResolvedValue({ ok: true });
  vi.mocked(updateLoan).mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("LoanDetailsForm SSS employee identity", () => {
  it("allows Hold as an inactive reason and submits it", async () => {
    const onSaved = vi.fn();
    render(
      <LoanDetailsForm
        employees={[employee]}
        provider="SSS"
        initialEmployeeId={employee.id}
        lockEmployeeSelection
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    const status = screen.getByLabelText("Status");
    const reason = screen.getByLabelText("Reason");
    expect(reason).toBeDisabled();

    fireEvent.change(status, { target: { value: "INACTIVE" } });
    expect(reason).toBeEnabled();
    expect(screen.getByRole("option", { name: "Fully Paid" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Closed" })).toBeInTheDocument();
    fireEvent.change(reason, { target: { value: "Hold" } });
    expect(reason).toHaveValue("Hold");

    fireEvent.change(screen.getByLabelText(/Loan Type/), { target: { value: "Salary" } });
    fireEvent.change(screen.getByLabelText(/Loan Account Number/), { target: { value: "SSS-ACC-42" } });
    fireEvent.change(screen.getByLabelText(/Monthly Amortization/), { target: { value: "1500" } });
    fireEvent.click(screen.getByRole("button", { name: "Add Loan" }));

    await waitFor(() => {
      expect(createLoan).toHaveBeenCalledWith(expect.objectContaining({
        status: "INACTIVE",
        statusReason: "Hold",
      }));
      expect(onSaved).toHaveBeenCalledOnce();
    });
  });

  it("recalculates the first payment date and per-cutoff value for SSS", () => {
    render(
      <LoanDetailsForm
        employees={[employee]}
        provider="SSS"
        initialEmployeeId={employee.id}
        lockEmployeeSelection
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Loan Type/), { target: { value: "Salary" } });
    fireEvent.change(screen.getByLabelText("Loan Date"), { target: { value: "2025-02-28" } });
    fireEvent.change(screen.getByLabelText(/Monthly Amortization/), { target: { value: "1001.01" } });

    expect(screen.getByLabelText("Start of Payment")).toHaveTextContent("April 28, 2025");
    expect(screen.getByLabelText("Per Cut-Off (₱)")).toHaveTextContent("₱500.51");

    fireEvent.change(screen.getByLabelText(/Loan Type/), { target: { value: "Emergency" } });
    expect(screen.getByLabelText("Start of Payment")).toHaveTextContent("August 28, 2025");
  });

  it("shows the selected employee's SSS number without exposing their biometric number", async () => {
    const onSaved = vi.fn();
    render(
      <LoanDetailsForm
        employees={[employee]}
        provider="SSS"
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    const employeeSelect = screen.getByRole("combobox", { name: /Employee/ });
    expect(screen.getByRole("option", { name: "Ava Reyes" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Biometric/ })).not.toBeInTheDocument();
    fireEvent.change(employeeSelect, { target: { value: String(employee.id) } });

    expect(screen.getByLabelText("SSS Number")).toHaveTextContent("12-3456789-0");
    expect(screen.queryByText(/BIO-0042/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Loan Type/), { target: { value: "Salary" } });
    fireEvent.change(screen.getByLabelText(/Loan Account Number/), { target: { value: "SSS-ACC-42" } });
    fireEvent.change(screen.getByLabelText(/Monthly Amortization/), { target: { value: "1500" } });
    fireEvent.click(screen.getByRole("button", { name: "Add Loan" }));

    await waitFor(() => {
      expect(createLoan).toHaveBeenCalledWith(expect.objectContaining({
        employeeId: employee.id,
        provider: "SSS",
        loanAccountNumber: "SSS-ACC-42",
      }));
      expect(onSaved).toHaveBeenCalledOnce();
    });
  });

  it("shows requested SSS edit fields and preserves the saved Loan Amount on update", async () => {
    const onSaved = vi.fn();
    const editingLoan = {
      id: "loan-42",
      provider: "SSS" as const,
      loanType: "Salary",
      loanAccountNumber: "SSS-ACC-42",
      loanDate: "2025-02-28",
      terms: "",
      statusReason: "",
      totalAmount: "10000.00",
      monthlyAmortization: "1500.00",
      outstandingBalance: "",
      status: "ACTIVE" as const,
      employeeName: "Ava Reyes",
      employeeNameMiddleInitial: "",
      employeeSssNumber: employee.sssNumber,
      employeeId: employee.id,
      employeeEmployerId: 7,
      employerName: "Example Employer",
    };
    const { container } = render(
      <LoanDetailsForm
        employees={[employee]}
        provider="SSS"
        editingLoan={editingLoan}
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Employee Details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Loan Details" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Loan Amounts" })).toBeInTheDocument();
    expect(screen.getByLabelText("SSS Number")).toHaveTextContent(employee.sssNumber);
    expect(screen.getByLabelText("Start of Payment")).toBeInTheDocument();
    expect(screen.getByLabelText(/Monthly Amortization/)).toBeInTheDocument();
    expect(screen.getByLabelText("Per Cut-Off (₱)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Loan Amount (₱)")).not.toBeInTheDocument();
    expect(container.querySelector<HTMLInputElement>('input[name="totalAmount"]')).toHaveValue("10000.00");

    fireEvent.change(screen.getByLabelText(/Monthly Amortization/), { target: { value: "1600" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(updateLoan).toHaveBeenCalledWith(expect.objectContaining({
        id: editingLoan.id,
        employeeId: employee.id,
        totalAmount: editingLoan.totalAmount,
        monthlyAmortization: "1600",
      }));
      expect(onSaved).toHaveBeenCalledOnce();
    });
  });

  it("shows the selected employee in the locked SSS flow and keeps the number hidden", () => {
    const { container } = render(
      <LoanDetailsForm
        employees={[employee]}
        provider="SSS"
        initialEmployeeId={employee.id}
        lockEmployeeSelection
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("SSS Number")).toHaveTextContent(employee.sssNumber);
    expect(screen.queryByText(/BIO-0042/)).not.toBeInTheDocument();
    expect(container.querySelector('input[name="employeeId"]')).toHaveValue("42");
    expect(screen.queryByRole("combobox", { name: /Employee/ })).not.toBeInTheDocument();
  });

  it("blocks the SSS loan step when the employee has no Biometric Number", () => {
    render(
      <LoanDetailsForm
        employees={[{ ...employee, biometricNo: null }]}
        provider="SSS"
        initialEmployeeId={employee.id}
        lockEmployeeSelection
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Biometric Number is required");
    expect(screen.getByRole("button", { name: "Add Loan" })).toBeDisabled();
  });
});
