import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SssListReportEditDialog } from "./ListReportEditDialog";
import type { ContributionReport } from "@/components/contribution-provider/types";

afterEach(cleanup);

const row: ContributionReport = {
  id: 21,
  employerName: "Example Employer",
  employerSssNumber: "01-2345678-9",
  prn: "PRN-2026-10",
  applicableMonth: 10,
  applicableYear: 2026,
  amountDue: "240.00",
  amountPaid: null,
  entries: [
    { id: 1, employeeName: "Dela Cruz, Juan P.", employeeSssNumber: "34-1234567-8", employeeSs: "180.00", employerSs: "120.00", ec: "60.00", totalAmount: "240.00" },
  ],
};

describe("Contribution list Edit SSS Report dialog", () => {
  it("opens with the report heading, subtitle, and employee breakdown", async () => {
    render(
      <SssListReportEditDialog
        row={row}
        refreshSssRecords={async () => { }}
        setNotice={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit SSS Report" })).toBeInTheDocument();
    expect(screen.getByText("Correct the report information and employee breakdown.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Dela Cruz, Juan P.")).toBeInTheDocument());
    expect(screen.getByDisplayValue("PRN-2026-10")).toBeInTheDocument();
    expect(screen.getByText("Employee Entries")).toBeInTheDocument();
  });
});
