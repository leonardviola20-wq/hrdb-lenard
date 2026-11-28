import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sumGrabSaleEntries, type GrabSaleEntry } from "@/lib/grab-sales";
import { GrabSalesList, type GrabSalesPrintSelection } from "./GrabSalesList";

afterEach(cleanup);

const defaultProps = {
  selectedMonth: 11,
  selectedYear: 2026,
};

const entry: GrabSaleEntry = {
  id: 7,
  date: "2026-11-25T00:00:00.000Z",
  numberOfOrders: 3,
  orderValue: 100,
  commission: 15,
  merchantPromo: 2,
  earnings: 83,
  adjustments: 1,
  totalEarnings: 82,
  branch: "Greenhills",
  employerId: 4,
};

const laterEntry: GrabSaleEntry = {
  id: 9,
  date: "2026-12-01T00:00:00.000Z",
  numberOfOrders: 1,
  orderValue: 50,
  commission: 7.5,
  merchantPromo: 0,
  earnings: 42.5,
  adjustments: 0,
  totalEarnings: 42.5,
  branch: null,
};

describe("GrabSalesList", () => {
  it("shows the branch label under the heading and entries count at the right when a branch is selected, without a Branch column", () => {
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        employerName="Example Employer"
        selectedBranch="Greenhills"
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("Example Employer")).toBeInTheDocument();
    expect(screen.getByText("11/25/2026")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Branch" })).not.toBeInTheDocument();
    expect(screen.queryByText("GH")).not.toBeInTheDocument();
    expect(screen.getByText("Greenhills")).toBeInTheDocument();
    expect(screen.getByText("1 entry")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Action" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Earnings" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Previous|Next/ })).not.toBeInTheDocument();
  });

  it("shows the Branch column with codes (dash for blank) when all branches are active, with no header label", () => {
    render(
      <GrabSalesList
        entries={[entry, laterEntry]}
        totals={sumGrabSaleEntries([entry, laterEntry])}
        total={2}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByRole("columnheader", { name: "Branch" })).toBeInTheDocument();
    expect(screen.getByText("GH")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText(/All branches/)).not.toBeInTheDocument();
    expect(screen.getByText("2 entries")).toBeInTheDocument();
  });

  it("sorts entries by date ascending and exposes View/Edit/Delete through the ellipsis menu", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <GrabSalesList
        entries={[laterEntry, entry]}
        totals={sumGrabSaleEntries([entry, laterEntry])}
        total={2}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    const rows = screen.getAllByRole("row");
    const bodyRows = rows.filter((row) => row.querySelectorAll("td").length > 0);
    expect(bodyRows[0]).toHaveTextContent("11/25/2026");
    expect(bodyRows[1]).toHaveTextContent("12/01/2026");

    expect(screen.queryByRole("menu", { name: /Sales entry actions/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More actions for sales entry 11/25/2026" }));
    expect(screen.getByRole("menu", { name: "Sales entry actions 11/25/2026" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledWith(entry);
    expect(screen.queryByRole("menu", { name: "Sales entry actions 11/25/2026" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "More actions for sales entry 12/01/2026" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledWith(laterEntry);
  });

  it("shows entry details in the View dialog", () => {
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "More actions for sales entry 11/25/2026" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "View" }));
    const dialog = screen.getByRole("dialog", { name: "Sales entry" });
    expect(screen.getByText("GH · Greenhills")).toBeInTheDocument();
    expect(screen.getByText("Sales")).toBeInTheDocument();
    expect(screen.getByText("Result")).toBeInTheDocument();
    expect(dialog).toHaveTextContent("100.00");
    expect(dialog).toHaveTextContent("83.00");
    expect(dialog).toHaveTextContent("82.00");
    fireEvent.click(screen.getByRole("button", { name: "Close sales entry details" }));
    expect(screen.queryByRole("dialog", { name: "Sales entry" })).not.toBeInTheDocument();
  });

  it("exposes a popup print selector with Monthly/Annual toggles and Period Covered date inputs", () => {
    const onPrint = vi.fn();
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.queryByRole("dialog", { name: "Print report" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    const popup = screen.getByRole("dialog", { name: "Print report" });
    expect(popup).toBeInTheDocument();

    // Monthly defaults to the selected list month.
    const startInput = screen.getByLabelText("Start") as HTMLInputElement;
    const endInput = screen.getByLabelText("End") as HTMLInputElement;
    expect(startInput.value).toBe("2026-11-01");
    expect(endInput.value).toBe("2026-11-30");

    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(onPrint).toHaveBeenCalledWith({
      scope: "monthly",
      period: { start: "2026-11-01", end: "2026-11-30" },
    } satisfies GrabSalesPrintSelection);
    expect(screen.queryByRole("dialog", { name: "Print report" })).not.toBeInTheDocument();

    // Annual shows month selectors (abbreviated month names) covering the full selected year.
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    fireEvent.click(screen.getByRole("button", { name: "Annual" }));
    const annualStart = screen.getByLabelText("Start") as HTMLSelectElement;
    const annualEnd = screen.getByLabelText("End") as HTMLSelectElement;
    expect(annualStart).toHaveValue("1");
    expect(annualEnd).toHaveValue("12");
    // The abbreviated month options are present in the Start selector.
    expect(annualStart).toHaveTextContent("Jan");
    expect(annualStart).toHaveTextContent("Dec");
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(onPrint).toHaveBeenCalledWith({
      scope: "yearly",
      period: { start: "2026-01-01", end: "2026-12-31" },
    });
  });

  it("annual month selection expands to the first and last day of the chosen months", () => {
    const onPrint = vi.fn();
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    fireEvent.click(screen.getByRole("button", { name: "Annual" }));
    const startSelect = screen.getByLabelText("Start") as HTMLSelectElement;
    const endSelect = screen.getByLabelText("End") as HTMLSelectElement;

    // Choose Mar → Jun 2026.
    fireEvent.change(startSelect, { target: { value: "3" } });
    fireEvent.change(endSelect, { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(onPrint).toHaveBeenCalledWith({
      scope: "yearly",
      period: { start: "2026-03-01", end: "2026-06-30" },
    } satisfies GrabSalesPrintSelection);
  });

  it("disables the annual Print button when the start month is after the end month", () => {
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    fireEvent.click(screen.getByRole("button", { name: "Annual" }));
    const startSelect = screen.getByLabelText("Start") as HTMLSelectElement;
    const endSelect = screen.getByLabelText("End") as HTMLSelectElement;
    // Start in June, keep the end in January → reversed range.
    fireEvent.change(startSelect, { target: { value: "6" } });
    fireEvent.change(endSelect, { target: { value: "1" } });
    expect(screen.getByRole("button", { name: "Print" })).toBeDisabled();
  });

  it("re-derives the period covered when the monthly filter changes, even with the popup already open", () => {
    const onPrint = vi.fn();
    const { rerender } = render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        selectedMonth={11}
        selectedYear={2026}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    expect((screen.getByLabelText("Start") as HTMLInputElement).value).toBe("2026-11-01");

    // The user changes the monthly filter to January 2026 while the popup is open.
    rerender(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        selectedMonth={1}
        selectedYear={2026}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    const startInput = screen.getByLabelText("Start") as HTMLInputElement;
    const endInput = screen.getByLabelText("End") as HTMLInputElement;
    expect(startInput.value).toBe("2026-01-01");
    expect(endInput.value).toBe("2026-01-31");
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(onPrint).toHaveBeenCalledWith({
      scope: "monthly",
      period: { start: "2026-01-01", end: "2026-01-31" },
    } satisfies GrabSalesPrintSelection);
  });

  it("shows the selected branch in the print popup and resets the period when the branch changes", () => {
    const onPrint = vi.fn();
    const { rerender } = render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        selectedBranch="Greenhills"
        {...defaultProps}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    const popup = screen.getByRole("dialog", { name: "Print report" });
    expect(popup).toHaveTextContent("Branch: Greenhills");

    fireEvent.click(screen.getByRole("button", { name: "Annual" }));
    fireEvent.change(screen.getByLabelText("Start") as HTMLSelectElement, { target: { value: "3" } });
    expect((screen.getByLabelText("Start") as HTMLSelectElement).value).toBe("3");

    // Switching the branch filter re-derives the period from the new branch scope.
    rerender(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        selectedBranch="Shangri-la"
        {...defaultProps}
        onPrint={onPrint}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Print report" })).toHaveTextContent("Branch: Shangri-la");
    expect((screen.getByLabelText("Start") as HTMLSelectElement).value).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    expect(onPrint).toHaveBeenCalledWith({
      scope: "yearly",
      period: { start: "2026-01-01", end: "2026-12-31" },
    } satisfies GrabSalesPrintSelection);
  });

  it("closes the print popup when the backdrop is clicked or Escape is pressed", () => {
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    const popup = screen.getByRole("dialog", { name: "Print report" });
    // The popup is modal and centered: its backdrop is the fixed overlay parent.
    expect(popup.parentElement).toHaveClass("fixed", "inset-0");

    fireEvent.click(screen.getByRole("button", { name: "Close print options" }));
    expect(screen.queryByRole("dialog", { name: "Print report" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    fireEvent.click(screen.getByRole("dialog", { name: "Print report" }).parentElement as HTMLElement);
    expect(screen.queryByRole("dialog", { name: "Print report" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Print report" })).not.toBeInTheDocument();
  });

  it("disables the Print button when the period range is invalid", () => {
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Print options" }));
    const startInput = screen.getByLabelText("Start") as HTMLInputElement;
    fireEvent.change(startInput, { target: { value: "2026-12-01" } });
    expect(screen.getByRole("button", { name: "Print" })).toBeDisabled();
  });
});

describe("GrabSalesList banded rows", () => {
  it("applies banded background to every other data row", () => {
    render(
      <GrabSalesList
        entries={[entry, laterEntry, { ...laterEntry, id: 11, date: "2026-12-02T00:00:00.000Z" }]}
        totals={sumGrabSaleEntries([entry, laterEntry])}
        total={3}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    const rows = Array.from(document.querySelectorAll("tbody tr"));
    expect(rows.length).toBe(3);
    expect(rows[0].className).toBe("transition-colors hover:bg-slate-50");
    expect(rows[1].className).toContain("bg-slate-50");
    expect(rows[2].className).toBe("transition-colors hover:bg-slate-50");
  });
});
