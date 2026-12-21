import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GrabSalesEntryForm } from "./GrabSalesEntryForm";

afterEach(cleanup);

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText("# Orders"), { target: { value: "4" } });
  fireEvent.change(screen.getByLabelText("Order Value"), { target: { value: "250" } });
}

describe("GrabSalesEntryForm", () => {
  it("preserves values and displays the error when saving fails", async () => {
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue({ ok: false, error: "Database unavailable" });
    const { container } = render(<GrabSalesEntryForm onClose={onClose} onSave={onSave} />);

    fillRequiredFields();
    fireEvent.submit(container.querySelector("form")!);

    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
    expect(screen.getByLabelText("# Orders")).toHaveValue(4);
    expect(screen.getByLabelText("Order Value")).toHaveValue(250);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("clears the entry and closes only after a successful save", async () => {
    const onClose = vi.fn();
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const { container } = render(<GrabSalesEntryForm onClose={onClose} onSave={onSave} />);

    fillRequiredFields();
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(screen.getByLabelText("# Orders")).toHaveValue(null);
    expect(screen.getByLabelText("Order Value")).toHaveValue(null);
    expect(onSave).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ merchantPromo: 0 }));
  });

  it("uses the page branch as a read-only reference and allows no merchant promo", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const { container } = render(
      <GrabSalesEntryForm onClose={vi.fn()} onSave={onSave} defaultBranch="Greenhills" />,
    );

    expect(screen.getByText("Greenhills")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Branch Name" })).not.toBeInTheDocument();

    fillRequiredFields();
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ merchantPromo: 0, branch: "Greenhills" }));
  });

  it("uses the current branch short address without falling back to another branch address", () => {
    const resolveBranchAddress = vi.fn((branch: string | null) => branch === "Greenhills" ? "GH short address" : null);
    const { rerender } = render(
      <GrabSalesEntryForm
        onClose={vi.fn()}
        onSave={vi.fn()}
        defaultBranch="Greenhills"
        branchAddress="unrelated address"
        resolveBranchAddress={resolveBranchAddress}
      />,
    );

    expect(screen.getByText("GH short address")).toBeInTheDocument();
    rerender(
      <GrabSalesEntryForm
        onClose={vi.fn()}
        onSave={vi.fn()}
        defaultBranch="Shangri-la"
        branchAddress="unrelated address"
        resolveBranchAddress={resolveBranchAddress}
      />,
    );
    expect(screen.getByText("Address not set")).toBeInTheDocument();
    expect(resolveBranchAddress).toHaveBeenLastCalledWith("Shangri-la");
  });

  it("shows Branch and Address above underlined Select Date in the header", () => {
    render(<GrabSalesEntryForm onClose={vi.fn()} onSave={vi.fn()} />);
    const scope = screen.getByRole("region", { name: "Sales entry scope" });
    const header = scope.firstElementChild;
    const branch = screen.getByText("No branch selected");
    const address = screen.getByText("Address not set");
    const date = screen.getByLabelText("Select Date:");
    const branchRow = header?.children[0];
    const dateRow = header?.children[1];

    expect(header).toHaveClass("space-y-3");
    expect(scope).not.toHaveClass("rounded-xl");
    expect(scope).not.toHaveClass("border");
    expect(scope).not.toHaveClass("bg-slate-50");
    expect(scope).not.toHaveClass("p-4");
    expect(branchRow).toContainElement(branch);
    expect(branchRow).toContainElement(address);
    expect(branchRow).toHaveClass("border-b", "border-slate-300", "pb-3");
    expect(dateRow).toContainElement(date);
    expect(dateRow?.children[0]).toHaveTextContent("Select Date:");
    expect(dateRow?.children[1]).toHaveAttribute("type", "date");
    expect(date).toHaveClass("border-0", "border-b", "border-slate-300");
    expect(date).not.toHaveClass("rounded-lg", "bg-white");
    expect(date).toHaveClass("w-44");
    expect(date).toHaveClass("max-w-full");
    expect(branch).toHaveClass("text-lg", "font-semibold");
    expect(scope.querySelector("#grab-sale-branch")).not.toBeInTheDocument();
    expect(address).not.toHaveClass("border", "bg-white", "rounded-lg");
    expect(within(scope).queryByText("Address", { selector: "span" })).not.toBeInTheDocument();
  });

  it("renders the sales breakdown in calculation order with live values", () => {
    render(<GrabSalesEntryForm onClose={vi.fn()} onSave={vi.fn()} />);
    const salesCard = screen.getByRole("region", { name: "Sales" });

    const labels = Array.from(salesCard.querySelectorAll("label, dt"), (label) => label.textContent?.trim());

    expect(labels).toEqual([
      "# Orders",
      "Order Value",
      "Merchant Promo",
      "Adjustments",
      "Commission 15%",
      "Earnings",
      "Total Earnings",
    ]);
    const entryGrid = salesCard.querySelector(".grid");
    expect(entryGrid).toHaveClass("sm:grid-cols-2", "md:grid-cols-4");
    expect(entryGrid?.querySelectorAll("input")).toHaveLength(4);
    expect(Array.from(entryGrid?.querySelectorAll("label") ?? [], (label) => label.textContent?.trim())).toEqual([
      "# Orders",
      "Order Value",
      "Merchant Promo",
      "Adjustments",
    ]);
    expect(screen.getByText("Net Sales", { selector: "p" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Order Value"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Merchant Promo"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Adjustments"), { target: { value: "65" } });

    expect(screen.getByText("900.00", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("135.00", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("765.00", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("830.00", { exact: true })).toBeInTheDocument();
    expect(salesCard).toHaveTextContent("Earnings plus Adjustments");
  });
});
