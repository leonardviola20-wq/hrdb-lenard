import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Dispatch, SetStateAction } from "react";
import type { DraftFormState, Report } from "../shared/types";
import { ReportFields } from "./ReportFields";

afterEach(cleanup);

const emptyDraft: DraftFormState = {
  employerId: "2",
  prn: "",
  month: "2",
  year: "2026",
  amountDue: "",
};
const emptySetDraft: Dispatch<SetStateAction<DraftFormState>> = () => {};
const existingReport: Report = {
  id: 1,
  kind: "CONTRIBUTION",
  employerId: 2,
  employerName: "Example Employer",
  employerAddress: null,
  employerSssNumber: null,
  prn: "PRN-1",
  applicableMonth: 1,
  applicableYear: 2026,
  amountDue: "100.00",
  amountPaid: null,
  paymentType: null,
  payDate: null,
  sssBranch: null,
  transactionReference: null,
  createdAt: "2026-01-15T00:00:00.000Z",
  createdBy: null,
  creator: null,
  entries: [],
};

function renderFields(overrides: Partial<Parameters<typeof ReportFields>[0]> = {}) {
  return render(
    <ReportFields
      kind="CONTRIBUTION"
      editReport={null}
      employers={[]}
      draft={emptyDraft}
      setDraft={emptySetDraft}
      existingLoanReportMonths={new Set()}
      existingContributionReportMonths={new Set([1])}
      currentYear={2026}
      clearError={() => {}}
      clearEntries={() => {}}
      {...overrides}
    />,
  );
}

describe("ReportFields Applicable Month", () => {
  it("shows only available contribution months without the unavailable-month helper", () => {
    renderFields();

    expect(screen.queryByRole("option", { name: "January" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "February" })).not.toBeDisabled();
    expect(screen.queryByText(/Months marked/)).not.toBeInTheDocument();
  });

  it("shows a clear message when every month is occupied", () => {
    renderFields({ existingContributionReportMonths: new Set(Array.from({ length: 12 }, (_, index) => index + 1)) });

    expect(within(screen.getByRole("combobox", { name: /Applicable Month/ })).getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("No months are available for this employer and year.");
  });

  it("does not disable a report's existing month while editing", () => {
    renderFields({ editReport: existingReport });

    expect(screen.getByRole("option", { name: "January" })).not.toBeDisabled();
  });

  it("shows only available loan months without the unavailable-month helper", () => {
    renderFields({
      kind: "LOAN",
      existingLoanReportMonths: new Set([1]),
      existingContributionReportMonths: new Set(),
    });

    expect(screen.queryByRole("option", { name: "January" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "February" })).not.toBeDisabled();
    expect(screen.queryByText(/Months marked/)).not.toBeInTheDocument();
  });

  it("shows a clear message when every loan month is occupied", () => {
    renderFields({
      kind: "LOAN",
      existingLoanReportMonths: new Set(Array.from({ length: 12 }, (_, index) => index + 1)),
      existingContributionReportMonths: new Set(),
    });

    expect(within(screen.getByRole("combobox", { name: /Applicable Month/ })).getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("No months are available for this employer and year.");
  });
});
