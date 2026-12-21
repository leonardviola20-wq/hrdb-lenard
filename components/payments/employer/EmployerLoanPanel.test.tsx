import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import EmployerLoanPanel from "./EmployerLoanPanel";

describe("EmployerLoanPanel", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows only the five newest loan payment-history rows in the shared list style", async () => {
    const payments = Array.from({ length: 8 }, (_, index) => {
      const month = 12 - index;
      return {
        id: index + 1,
        applicableMonth: month,
        applicableYear: 2026,
        amountDue: "1000.00",
        amountPaid: "500.00",
        payDate: `2026-${String(month).padStart(2, "0")}-05T00:00:00.000Z`,
      };
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ payments }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<EmployerLoanPanel employerId="42" />);

    await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(6));
    expect(screen.getByText("August 2026")).toBeInTheDocument();
    expect(screen.queryByText("July 2026")).not.toBeInTheDocument();
    expect(screen.getByText("Dec 2026")).toHaveClass("sm:hidden");
    expect(screen.getByText("December 2026")).toHaveClass("hidden", "sm:inline");
    expect(screen.getByText("Period Covered")).toBeInTheDocument();
    expect(screen.getByText("Pay Date")).toHaveClass("hidden", "sm:table-cell");
    expect(screen.getByText("Amount")).toBeInTheDocument();
    expect(screen.getByText("Amount Paid")).toHaveClass("hidden", "sm:inline");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reports/sss?view=payments&kind=LOAN&employerId=42",
      expect.objectContaining({ cache: "no-store" }),
    );
  });
});
