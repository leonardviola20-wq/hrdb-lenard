import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SssContributionRowActions from "./SssContributionRowActions";

afterEach(cleanup);

describe("SSS contribution row actions", () => {
  it("uses a distinct banknotes icon for Add Payment", () => {
    render(
      <SssContributionRowActions
        report={{
          id: 1,
          employerName: "Example Employer",
          applicableMonth: 11,
          applicableYear: 2026,
          amountDue: "240.00",
          entries: [],
        }}
        canEditPayments
        onView={vi.fn()}
        onPayment={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Actions for 11/2026 contribution report" }));
    const addPaymentIcon = screen.getByRole("button", { name: "Add payment" }).querySelector("svg");
    const editReportIcon = screen.getByRole("button", { name: "Edit report" }).querySelector("svg");

    expect(addPaymentIcon).not.toBeNull();
    expect(editReportIcon).not.toBeNull();
    expect(addPaymentIcon?.innerHTML).not.toEqual(editReportIcon?.innerHTML);
  });
});
