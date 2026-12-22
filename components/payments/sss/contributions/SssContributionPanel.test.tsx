import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ContributionProviderPanel from "./SssContributionPanel";
import type { ContributionProvider } from "@/components/payments/contributions/types";

afterEach(cleanup);

function renderPanel(provider: ContributionProvider) {
  render(
    <ContributionProviderPanel
      provider={provider}
      allReportsMode
      employers={[{ id: 2, name: "Example Employer" }]}
      employersLoading={false}
      employerError=""
      selectedEmployerId="2"
      onEmployerChange={vi.fn()}
      reports={[]}
      reportError=""
      reportLoading={false}
      onViewReport={vi.fn()}
      statusFilter="all"
      yearFilter="all"
      availableYears={[2026]}
      onStatusFilterChange={vi.fn()}
      onYearFilterChange={vi.fn()}
    />,
  );
}

describe("ContributionProviderPanel filters", () => {
  it("uses compact Status and Year filters for SSS all-reports mode", () => {
    renderPanel("sss");

    const status = screen.getByLabelText("Status");
    const year = screen.getByLabelText("Year");
    const statusField = status.parentElement;
    const filterRow = statusField?.parentElement;

    expect(within(status).getByRole("option", { name: "All" })).toBeInTheDocument();
    expect(within(year).getByRole("option", { name: "All" })).toBeInTheDocument();
    expect(status).toHaveClass("w-full", "min-w-0", "sm:w-auto", "sm:min-w-36");
    expect(statusField).toHaveClass("min-w-0");
    expect(filterRow).toHaveClass("grid", "grid-cols-2", "sm:flex");
  });

  it("preserves the existing filter labels and sizing for other providers", () => {
    renderPanel("pagibig");

    const status = screen.getByLabelText("Payment status");
    const year = screen.getByLabelText("Applicable year");

    expect(within(status).getByRole("option", { name: "All statuses" })).toBeInTheDocument();
    expect(within(year).getByRole("option", { name: "All years" })).toBeInTheDocument();
    expect(status).toHaveClass("min-w-36");
    expect(status).not.toHaveClass("w-full");
  });
});
