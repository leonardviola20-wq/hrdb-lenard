import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SssPaymentsDialogs } from "./SssPaymentsDialogs";
import { useSssPaymentsActions } from "./useSssPaymentsActions";
import type { Report } from "@/components/payments/sss/reports/shared/types";

afterEach(cleanup);

function createReport(overrides: Partial<Report> = {}): Report {
  return {
    id: 8,
    kind: "LOAN",
    employerId: 2,
    employerName: "Example Employer",
    employerAddress: null,
    employerSssNumber: "1234567890",
    prn: "PRN-123",
    applicableMonth: 1,
    applicableYear: 2025,
    amountDue: "1200.00",
    amountPaid: null,
    paymentType: null,
    payDate: null,
    sssBranch: null,
    transactionReference: null,
    createdAt: "2025-01-01T00:00:00.000Z",
    createdBy: null,
    creator: null,
    entries: [],
    ...overrides,
  };
}

function renderPaymentsDialogs({
  report = createReport(),
  canEditPayments = true,
}: {
  report?: Report;
  canEditPayments?: boolean;
} = {}) {
  const refresh = vi.fn();
  function Harness() {
    const actions = useSssPaymentsActions({ refresh });
    return (
      <>
        <button type="button" onClick={() => actions.setViewReport(report)}>Show report</button>
        <button type="button" onClick={() => actions.openEditReport(report)}>Open edit directly</button>
        <SssPaymentsDialogs actions={actions} canEditPayments={canEditPayments} />
      </>
    );
  }
  render(<Harness />);
}

describe("SssPaymentsDialogs payment and admin actions", () => {
  it("keeps an unpaid Pending report in the normal report popup", () => {
    renderPaymentsDialogs();
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));

    expect(screen.getByRole("dialog", { name: "SSS Loan Report" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Payment" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue Draft" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete loan draft" })).not.toBeInTheDocument();
  });

  it.each([
    ["CONTRIBUTION", "contribution"],
    ["LOAN", "loan"],
  ] as const)("disables %s Print until a payment is recorded", (kind, reportName) => {
    renderPaymentsDialogs({ report: createReport({ kind }) });
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));

    expect(screen.getByRole("button", { name: `Print ${reportName} report` })).toBeDisabled();
  });

  it("allows Print after a partial payment is recorded", () => {
    renderPaymentsDialogs({
      report: createReport({ kind: "CONTRIBUTION", amountPaid: "500.00" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));

    expect(screen.getByRole("button", { name: "Print contribution report" })).toBeEnabled();
  });

  it("asks admins to update a fully paid report instead of opening a duplicate payment entry", () => {
    renderPaymentsDialogs({
      report: createReport({
        amountPaid: "1200.00",
        paymentType: "Bank",
        payDate: "2025-01-02",
        sssBranch: "Main",
        transactionReference: "REF-1",
      }),
    });

    fireEvent.click(screen.getByRole("button", { name: "Show report" }));
    expect(screen.getByRole("dialog", { name: "SSS Loan Report" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add Payment" }));

    expect(screen.getByRole("dialog", { name: "Payment already recorded" })).toHaveTextContent("already fully paid");
    expect(screen.queryByRole("dialog", { name: "Update Payment" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Update Payment" }));
    expect(screen.getByRole("dialog", { name: "Update Payment" })).toBeInTheDocument();
    expect(screen.getByLabelText("Amount Paid in pesos")).toHaveValue("1,200.00");
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeInTheDocument();
  });

  it("shows report Update only to admins when full payment is posted", () => {
    renderPaymentsDialogs({
      report: createReport({ amountPaid: "1200.00", payDate: "2025-01-02" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));
    expect(screen.getByRole("button", { name: "Update" })).toBeInTheDocument();
    cleanup();

    renderPaymentsDialogs({
      report: createReport({ amountPaid: "1200.00" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));
    expect(screen.queryByRole("button", { name: "Update" })).not.toBeInTheDocument();
    cleanup();

    renderPaymentsDialogs({
      report: createReport({ amountPaid: "1200.00", payDate: "2025-01-02" }),
      canEditPayments: false,
    });
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));
    expect(screen.queryByRole("button", { name: "Update" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete loan report" })).not.toBeInTheDocument();
  });

  it("does not render a directly opened report editor for a normal user", () => {
    renderPaymentsDialogs({
      report: createReport({ amountPaid: "1200.00", payDate: "2025-01-02" }),
      canEditPayments: false,
    });
    fireEvent.click(screen.getByRole("button", { name: "Open edit directly" }));
    expect(screen.queryByRole("dialog", { name: "Edit SSS Report" })).not.toBeInTheDocument();
  });

  it("moves an authorized delete request from the report view to confirmation", () => {
    renderPaymentsDialogs();
    fireEvent.click(screen.getByRole("button", { name: "Show report" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete loan report" }));

    const deleteDialog = screen.getByRole("dialog", { name: "Delete SSS Report?" });
    expect(deleteDialog).toHaveTextContent(/Delete the loan report for Example Employer/);
  });
});
