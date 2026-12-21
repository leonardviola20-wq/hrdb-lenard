import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LoanProviderCard from "./LoanProviderCard";

afterEach(cleanup);

describe("LoanProviderCard", () => {
  it("keeps the payments SSS full-list link without linking the dashboard card to a retired page", () => {
    render(
      <LoanProviderCard
        provider="SSS"
        loans={[]}
        employees={[]}
        employers={[]}
        reports={[]}
        onAddLoan={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Open full SSS loan list" })).toHaveAttribute(
      "href",
      "/payments/loans/sss-list",
    );
  });
});
