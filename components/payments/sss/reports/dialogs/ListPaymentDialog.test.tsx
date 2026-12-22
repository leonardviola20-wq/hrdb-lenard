import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SssListPaymentDialog } from "./ListPaymentDialog";
import type { ContributionReport } from "@/components/payments/contributions/types";
import type { PaymentFormState } from "../shared/types";

afterEach(cleanup);

const report: ContributionReport = {
  id: 12,
  employerName: "Example Employer",
  applicableMonth: 10,
  applicableYear: 2026,
  amountDue: "1500.00",
  amountPaid: null,
  entries: [],
};

const emptyForm: PaymentFormState = { amountPaid: "", paymentType: "", payDate: "", sssBranch: "", transactionReference: "" };

describe("Contribution list Record Payment dialog", () => {
  it("shows the same payment heading and details as the SSS reports page", () => {
    render(
      <SssListPaymentDialog
        report={report}
        paymentForm={emptyForm}
        setPaymentForm={vi.fn()}
        saving={false}
        error=""
        refreshSssRecords={async () => { }}
        setError={vi.fn()}
        setNotice={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Record Payment" })).toBeInTheDocument();
    expect(screen.getByText("Enter these details after the SSS payment has been made.")).toBeInTheDocument();
    for (const label of ["Amount Paid", "Payment Type", "Pay Date", "SSS Branch", "Transaction Reference"]) {
      expect(screen.getByText(label, { selector: "span" })).toBeInTheDocument();
    }
    expect(screen.getByText(/Example Employer/)).toBeInTheDocument();
    expect(screen.getByText(/Amount Due: ₱1,500\.00/)).toBeInTheDocument();
  });

  it("closes the dialog instead of leaving the page after a successful save", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ report: {} }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const refreshSssRecords = vi.fn(async () => { });
    const onSaved = vi.fn();
    const setNotice = vi.fn();

    render(
      <SssListPaymentDialog
        report={report}
        paymentForm={{ amountPaid: "1500.00", paymentType: "Cash", payDate: "2026-10-20", sssBranch: "Makati", transactionReference: "REF-1" }}
        setPaymentForm={vi.fn()}
        saving={false}
        error=""
        refreshSssRecords={refreshSssRecords}
        setError={vi.fn()}
        setNotice={setNotice}
        onSaved={onSaved}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save Payment" }));
    await screen.findByRole("button", { name: "Save Payment" });

    expect(fetchMock).toHaveBeenCalledWith("/api/reports/sss/12", expect.objectContaining({ method: "PATCH" }));
    expect(refreshSssRecords).toHaveBeenCalledTimes(1);
    expect(setNotice).toHaveBeenCalledWith("Payment details saved.");
    expect(onSaved).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
