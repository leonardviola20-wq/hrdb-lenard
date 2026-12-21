import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PaymentsLanding from "./PaymentsLanding";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
}));

vi.mock("@/components/payments/employer/usePaymentsEmployerProfile", () => ({
  usePaymentsEmployerProfile: () => ({
    employers: [{ id: 17, name: "Mizan Food OPC" }],
    employersLoading: false,
    employersError: "",
    employer: null,
    employerStatus: "idle",
    employerError: "",
  }),
}));

vi.mock("@/components/reports-dashboard/ReportsDashboardAnalyticsCard", () => ({
  default: ({ employerId }: { employerId: string }) => (
    <div data-testid="contribution-analytics" data-employer-id={employerId}>Contribution Analytics</div>
  ),
}));

vi.mock("@/components/reports-dashboard/LoanPaymentAnalyticsCard", () => ({
  default: ({ employerId }: { employerId: string }) => (
    <div data-testid="loan-analytics" data-employer-id={employerId}>Loan Analytics</div>
  ),
}));

afterEach(cleanup);

describe("PaymentsLanding analytics scope", () => {
  it("starts both analytics panels unfiltered on load", () => {
    render(<PaymentsLanding />);

    expect(screen.getByTestId("contribution-analytics").getAttribute("data-employer-id")).toBe("");
    expect(screen.getByTestId("loan-analytics").getAttribute("data-employer-id")).toBe("");
  });
});
