import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EmployerAgencyPanel } from "./EmployerAgencyPanel";

vi.mock("./useEmployerPaymentSummary", () => ({
  useEmployerPaymentSummary: () => ({
    data: {
      history: [{
        id: 1,
        applicableMonth: 1,
        applicableYear: 2026,
        amountDue: "100.00",
        amountPaid: "100.00",
        payDate: "2026-02-05",
        paid: true,
        kind: "CONTRIBUTION",
      }],
      pending: [{
        id: 3,
        applicableMonth: 10,
        applicableYear: 2025,
        amountDue: "80.00",
        amountPaid: null,
        payDate: null,
        paid: false,
        kind: "CONTRIBUTION",
        manual: true,
      }],
      pendingCount: 1,
      loanHistory: [{
        id: 2,
        applicableMonth: 2,
        applicableYear: 2026,
        amountDue: "200.00",
        amountPaid: "200.00",
        payDate: "2026-03-05",
        paid: true,
        kind: "LOAN",
      }],
      loanPending: [{
        id: 4,
        applicableMonth: 9,
        applicableYear: 2025,
        amountDue: "90.00",
        amountPaid: null,
        payDate: null,
        paid: false,
        kind: "LOAN",
      }],
      loanPendingCount: 1,
    },
    error: undefined,
  }),
}));

vi.mock("./EmployerLoanPanel", () => ({
  default: () => <section aria-label="SSS loan history">SSS loan history</section>,
}));

describe("EmployerAgencyPanel", () => {
  it("keeps the SSS employer number and Open link with separate contribution and loan sections", () => {
    render(<EmployerAgencyPanel agency="sss" employerId="42" providerNumber="SSS-42" />);

    const mainCard = screen.getByRole("region", { name: "SSS" });
    const historyLists = within(mainCard).getByRole("group", { name: "Payment history lists" });
    expect(screen.getByRole("heading", { name: "SSS" })).toBeVisible();
    expect(screen.getByText("SSS-42")).toBeVisible();
    expect(screen.getByRole("link", { name: "Open SSS" })).toHaveAttribute("href", "/payments/sss?employerId=42&kind=CONTRIBUTION");
    expect(screen.queryByRole("heading", { name: "Payment History" })).not.toBeInTheDocument();
    expect(within(historyLists).getAllByRole("region")).toHaveLength(2);
    const contribution = within(historyLists).getByRole("region", { name: "Contribution payment history" });
    expect(contribution).toBeVisible();
    expect(within(contribution).getByText("100.00")).toHaveClass("font-semibold");
    expect(within(contribution).getByText("Jan 2026")).toHaveClass("sm:hidden");
    expect(within(contribution).getByText("January 2026")).toHaveClass("hidden", "sm:inline");
    expect(within(contribution).getByText("Pay Date")).toHaveClass("hidden", "sm:table-cell");
    expect(within(contribution).getAllByText("Amount").map((label) => label.className)).toContain("sm:hidden");
    expect(within(contribution).getByText("Amount Paid")).toHaveClass("hidden", "sm:inline");
    expect(within(contribution).getByText("Oct 2025")).toHaveClass("sm:hidden");
    expect(within(contribution).getByText("October 2025")).toHaveClass("hidden", "sm:inline");
    expect(within(contribution).queryByText("Period Covered:")).not.toBeInTheDocument();
    expect(within(contribution).queryByText("Pay Date:")).not.toBeInTheDocument();
    expect(within(contribution).queryByText("Amount Paid:")).not.toBeInTheDocument();
    expect(within(historyLists).getByRole("region", { name: "SSS loan history" })).toBeVisible();
  });

  it("shows Pag-IBIG contribution and loan entries in separate history lists", () => {
    render(<EmployerAgencyPanel agency="pagibig" employerId="42" providerNumber="MID-42" />);

    const historyLists = screen.getByRole("group", { name: "Payment history lists" });
    expect(within(historyLists).getAllByRole("region")).toHaveLength(2);
    const contribution = within(historyLists).getByRole("region", { name: "Contribution payment history" });
    const loans = within(historyLists).getByRole("region", { name: "Loans payment history" });
    expect(within(contribution).getByText("Jan 2026")).toHaveClass("sm:hidden");
    expect(within(loans).getByText("Feb 2026")).toHaveClass("sm:hidden");
    expect(within(contribution).getByText("Oct 2025")).toHaveClass("sm:hidden");
    expect(within(loans).getByText("Sep 2025")).toHaveClass("sm:hidden");
    expect(within(contribution).getByText("January 2026")).toBeVisible();
    expect(within(loans).getByText("February 2026")).toBeVisible();
    expect(within(contribution).queryByText("February 2026")).not.toBeInTheDocument();
    expect(within(loans).queryByText("January 2026")).not.toBeInTheDocument();
  });
});
