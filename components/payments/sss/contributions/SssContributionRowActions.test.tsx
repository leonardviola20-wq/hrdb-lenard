import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SssContributionRowActions from "./SssContributionRowActions";

afterEach(cleanup);

const baseReport = {
  id: 1,
  employerName: "Example Employer",
  applicableMonth: 11,
  applicableYear: 2026,
  amountDue: "240.00",
  entries: [],
};

describe("SSS contribution row actions", () => {
  it("uses a distinct banknotes icon for Record Payment", () => {
    render(
      <SssContributionRowActions
        report={baseReport}
        canEditPayments
        onView={vi.fn()}
        onPayment={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Actions for 11/2026 contribution report" }));
    const recordPaymentIcon = screen.getByRole("button", { name: "Record Payment" }).querySelector("svg");
    const editReportIcon = screen.getByRole("button", { name: "Edit SSS Report" }).querySelector("svg");

    expect(recordPaymentIcon).not.toBeNull();
    expect(editReportIcon).not.toBeNull();
    expect(recordPaymentIcon?.innerHTML).not.toEqual(editReportIcon?.innerHTML);
  });

  it("opens Record Payment and Edit SSS Report from the actions menu without leaving the list", () => {
    const onPayment = vi.fn();
    const onEdit = vi.fn();
    render(
      <SssContributionRowActions
        report={baseReport}
        canEditPayments
        onView={vi.fn()}
        onPayment={onPayment}
        onEdit={onEdit}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Actions for 11/2026 contribution report" }));
    fireEvent.click(screen.getByRole("button", { name: "Record Payment" }));
    expect(onPayment).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Actions for 11/2026 contribution report" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit SSS Report" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it("offers a direct Record Payment button to non-admins while the report is unpaid", () => {
    const onPayment = vi.fn();
    render(
      <SssContributionRowActions
        report={baseReport}
        canEditPayments={false}
        onView={vi.fn()}
        onPayment={onPayment}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Record Payment" }));
    expect(onPayment).toHaveBeenCalledTimes(1);
  });
});
