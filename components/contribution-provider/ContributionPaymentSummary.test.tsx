import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ContributionPaymentSummary from "./ContributionPaymentSummary";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ContributionPaymentSummary", () => {
  it("shows only fully paid SSS reports with a Paid status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        payments: [
          {
            applicableMonth: 1,
            applicableYear: 2026,
            payDate: "2026-02-01",
            amountDue: "100.00",
            amountPaid: "100.00",
          },
          {
            applicableMonth: 2,
            applicableYear: 2026,
            payDate: "2026-03-01",
            amountDue: "100.00",
            amountPaid: "99.99",
          },
          {
            applicableMonth: 3,
            applicableYear: 2026,
            payDate: "2026-04-01",
            amountDue: "100.00",
            amountPaid: "125.00",
          },
        ],
      }),
    }));

    render(<ContributionPaymentSummary employerId="2" provider="sss" />);

    const statusHeader = await screen.findByRole("columnheader", { name: "Status" });
    const januaryRow = screen.getByRole("row", { name: /January 2026/ });
    const januaryCells = within(januaryRow).getAllByRole("cell");
    expect(statusHeader).toHaveClass("hidden", "sm:block");
    const mobileStatus = within(januaryCells[0]).getByText("Paid");
    const desktopStatus = within(januaryCells[2]).getByText("Paid");
    expect(mobileStatus).toHaveClass("sm:hidden", "text-emerald-800");
    expect(mobileStatus.className).not.toContain("bg-");
    expect(desktopStatus).toHaveClass("text-emerald-800");
    expect(desktopStatus.className).not.toContain("bg-");
    expect(januaryCells[2]).toHaveClass("hidden", "sm:block");
    expect(screen.getByText("January 2026")).toBeInTheDocument();
    expect(screen.getByText("March 2026")).toBeInTheDocument();
    expect(screen.queryByText("February 2026")).not.toBeInTheDocument();
    expect(
      screen.getAllByText("Paid").filter((badge) => badge.classList.contains("sm:hidden")),
    ).toHaveLength(2);
  });
});
