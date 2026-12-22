import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ViewReportModal } from "./ViewReportModal";
import type { Report } from "../shared/types";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function createReport(kind: Report["kind"]): Report {
  return {
    id: 8,
    kind,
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
  };
}

describe("ViewReportModal actions", () => {
  it("uses accessible icon-only Delete, Add Payment, and Close buttons on mobile", () => {
    render(
      <ViewReportModal
        report={createReport("LOAN")}
        onClose={vi.fn()}
        canAddPayment
        canDelete
        onAddPayment={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const deleteButton = screen.getByRole("button", { name: "Delete loan report" });
    const addPaymentButton = screen.getByRole("button", { name: "Add Payment" });
    const closeButtons = screen.getAllByRole("button", { name: "Close" });
    const footerCloseButton = closeButtons[closeButtons.length - 1];

    for (const button of [deleteButton, addPaymentButton, footerCloseButton]) {
      expect(button).toHaveClass("h-10", "w-10", "sm:w-auto");
      expect(button).toHaveAttribute("title");
      expect(button.querySelector("span")).toHaveClass("hidden", "sm:inline");
    }
  });

  it.each([
    ["CONTRIBUTION", "contribution"],
    ["LOAN", "loan"],
  ] as const)("places %s printing above the footer actions", (kind, reportName) => {
    const onAddPayment = vi.fn();
    const onUpdate = vi.fn();
    const onDelete = vi.fn();
    const onClose = vi.fn();
    render(
      <ViewReportModal
        report={createReport(kind)}
        onClose={onClose}
        printPlacement="header"
        canAddPayment
        canUpdate
        canDelete
        onAddPayment={onAddPayment}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />,
    );

    const dialog = screen.getByRole("dialog");
    const printButton = screen.getByRole("button", { name: `Print ${reportName} report` });
    const addPaymentButton = screen.getByRole("button", { name: "Add Payment" });
    const updateButton = screen.getByRole("button", { name: "Update" });
    const deleteButton = screen.getByRole("button", { name: `Delete ${reportName} report` });
    const closeButtons = screen.getAllByRole("button", { name: "Close" });
    const closeButton = closeButtons[closeButtons.length - 1];

    expect(dialog.firstElementChild).toContainElement(printButton);
    expect(dialog.lastElementChild).toContainElement(addPaymentButton);
    expect(dialog.lastElementChild).toContainElement(updateButton);
    expect(dialog.lastElementChild).toContainElement(deleteButton);
    expect(dialog.lastElementChild).toContainElement(closeButton);

    fireEvent.click(addPaymentButton);
    fireEvent.click(updateButton);
    fireEvent.click(deleteButton);
    expect(onAddPayment).toHaveBeenCalledOnce();
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it("hides payment and update controls when the caller does not authorize them", () => {
    render(<ViewReportModal report={createReport("LOAN")} onClose={vi.fn()} />);

    expect(screen.queryByRole("button", { name: "Add Payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Update" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete loan report" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print loan report" })).toBeEnabled();
    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(2);
  });
});
