import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  SssPaymentsListCard,
  SSS_PAYMENTS_AMOUNT_LEFT,
  SSS_PAYMENTS_AMOUNT_WIDTH,
  SSS_PAYMENTS_COLUMNS,
} from "./SssPaymentsListCard";
import { PaymentsCount } from "./PaymentsCount";
import type { SssPaymentsRow } from "./useSssPaymentsData";

afterEach(cleanup);

const row: SssPaymentsRow = {
  id: 8,
  kind: "CONTRIBUTION",
  status: "REPORT",
  employerName: "Basirat OPC",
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
  employeeCount: 2,
  entries: [],
};

function renderCard(onView = vi.fn()) {
  render(
    <SssPaymentsListCard
      rows={[row]}
      onView={onView}
    />,
  );
  return onView;
}

describe("SssPaymentsListCard mobile layout", () => {
  it("renders the desktop columns in the requested order", () => {
    renderCard();

    const columnHeaders = screen.getAllByRole("columnheader");
    expect(columnHeaders.map((header) => header.textContent?.trim())).toEqual([
      "Period",
      "PRN",
      "Trans Ref#",
      "Emp",
      "Pay Date",
      "Status",
      "Amount",
    ]);
  });

  it("positions the desktop total within the fixed Amount column", () => {
    render(
      <SssPaymentsListCard
        rows={[row]}
        onView={vi.fn()}
        footer={
          <PaymentsCount
            total={1}
            noun="contribution payments"
            amountTotal="₱1,200.00"
            amountColumnLeft={SSS_PAYMENTS_AMOUNT_LEFT}
            amountColumnWidth={SSS_PAYMENTS_AMOUNT_WIDTH}
          />
        }
      />,
    );

    const table = screen.getByRole("table", { name: "SSS payments" });
    const total = within(table).getByText("₱1,200.00", { selector: "span.absolute" });
    // Draft actions sit after Amount, so the Amount column starts where Period..Status end.
    const amountColumnLeft = Object.values(SSS_PAYMENTS_COLUMNS)
      .slice(0, 6)
      .reduce((sum, width) => sum + width, 0);

    expect(total).toHaveStyle({
      left: `${amountColumnLeft}px`,
      width: `${SSS_PAYMENTS_COLUMNS.amount}px`,
      boxSizing: "border-box",
    });
  });

  it("shows only Period and Amount and opens the report when a row is tapped", () => {
    const onView = renderCard();
    const mobileList = screen.getByRole("region", { name: "SSS payments mobile list" });
    const mobileButton = within(mobileList).getByRole("button", { name: "View SSS contribution report for Jan 2025" });

    expect(mobileList).toHaveTextContent("Period Covered");
    expect(mobileList).toHaveTextContent("Amount");
    expect(within(mobileList).getByText("Jan 2025")).toBeInTheDocument();
    expect(mobileList).not.toHaveTextContent("PRN");
    expect(mobileList).not.toHaveTextContent("Status");
    expect(mobileList).not.toHaveTextContent("Pay Date");
    expect(mobileButton).toHaveClass("grid-cols-2");

    fireEvent.click(mobileButton);
    expect(onView).toHaveBeenCalledWith(row);
  });

  it("opens a saved report when a desktop row is clicked or keyboard-activated", () => {
    const onView = renderCard();
    const desktopRow = screen.getByRole("row", { name: "View SSS contribution report for JAN 2025" });

    fireEvent.click(desktopRow);
    fireEvent.keyDown(desktopRow, { key: "Enter" });
    fireEvent.keyDown(desktopRow, { key: " " });

    expect(onView).toHaveBeenCalledTimes(3);
    expect(onView).toHaveBeenCalledWith(row);
  });

  it("renders no row action column — the row opens the report popup", () => {
    renderCard();
    const table = screen.getByRole("table", { name: "SSS payments" });

    expect(within(table).queryByRole("button")).not.toBeInTheDocument();
    expect(within(table).queryByRole("columnheader", { name: "Draft actions" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(7);
  });

  it("marks a draft row with a Draft status that still opens the popup", () => {
    const onView = vi.fn();
    const draft = { ...row, status: "DRAFT" as const, payDate: null, transactionReference: null };
    render(<SssPaymentsListCard rows={[draft]} onView={onView} />);

    const draftRow = screen.getByRole("row", { name: "Continue SSS contribution draft for JAN 2025" });
    expect(within(draftRow).getByText("Draft")).toBeInTheDocument();
    expect(within(draftRow).queryByRole("button")).not.toBeInTheDocument();

    fireEvent.click(draftRow);
    expect(onView).toHaveBeenCalledWith(draft);
  });
});
