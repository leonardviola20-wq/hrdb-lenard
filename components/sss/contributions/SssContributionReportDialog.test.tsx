import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ContributionProviderReportDialog from "./SssContributionReportDialog";

afterEach(cleanup);

describe("ContributionProviderReportDialog", () => {
  it("shows a Payments/Employer/SSS/View breadcrumb for saved SSS reports", () => {
    render(
      <ContributionProviderReportDialog
        provider="sss"
        report={{
          id: 1,
          employerName: "Example Employer",
          employerAddress: "1 Main Street",
          applicableMonth: 11,
          applicableYear: 2026,
          amountDue: "240.00",
          entries: [],
        }}
        onClose={vi.fn()}
        sssContributionEmployerId="2"
      />,
    );

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(breadcrumb).toHaveTextContent(/Payments.*Employer.*SSS.*View/);
    expect(screen.getByRole("link", { name: "Payments" })).toHaveAttribute(
      "href",
      "/payments",
    );
    expect(screen.getByRole("link", { name: "Employer" })).toHaveAttribute(
      "href",
      "/payments?employerId=2",
    );
    expect(screen.getByRole("link", { name: "SSS" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=2&kind=CONTRIBUTION",
    );
  });
});
