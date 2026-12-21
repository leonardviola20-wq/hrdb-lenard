import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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
  totalEarnings: 84,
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
  it("caps the list card at 11 visible data rows without paginating entries", () => {
    const entries = Array.from({ length: 12 }, (_, index) => ({
      ...entry,
      id: index + 10,
      date: `2026-11-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`,
    }));

    render(
      <GrabSalesList
        entries={entries}
        totals={sumGrabSaleEntries(entries)}
        total={entries.length}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const card = screen.getByRole("heading", { name: "Daily sales entries" }).closest("section");
    expect(card).toHaveClass("flex-1", "min-h-0", "max-h-[calc(100dvh-13rem)]", "md:max-h-[697px]");
    expect(screen.getAllByRole("row")).toHaveLength(14);
  });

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
    expect(screen.queryByRole("columnheader", { name: "Action" })).not.toBeInTheDocument();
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

  it("shows Net Sales immediately before Total Earnings and includes its footer total", () => {
    const entries = [entry, laterEntry];
    render(
      <GrabSalesList
        entries={entries}
        totals={sumGrabSaleEntries(entries)}
        total={entries.length}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const table = screen.getByRole("table");
    const headers = Array.from(table.querySelectorAll("thead th")).map((header) => header.textContent?.trim());
    expect(headers.slice(-2)).toEqual(["Net Sales", "Total Earnings"]);

    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows[0].children).toHaveLength(9);
    expect(rows[0].children[7]).toHaveTextContent("98.00");
    expect(rows[0].children[8]).toHaveTextContent("84.00");

    const footerCells = table.querySelector("tfoot tr")?.children;
    expect(footerCells).toHaveLength(9);
    expect(footerCells?.[7]).toHaveTextContent("148.00");
    expect(footerCells?.[8]).toHaveTextContent("126.50");
  });

  it("sorts entries by date ascending and has no Action column or row menu", () => {
    render(
      <GrabSalesList
        entries={[laterEntry, entry]}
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

    const rows = screen.getAllByRole("row");
    const bodyRows = rows.filter((row) => row.querySelectorAll("td").length > 0);
    expect(bodyRows[0]).toHaveTextContent("11/25/2026");
    expect(bodyRows[1]).toHaveTextContent("12/01/2026");
    expect(screen.queryByRole("columnheader", { name: "Action" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /More actions for sales entry/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("menu", { name: /Sales entry actions/ })).not.toBeInTheDocument();
  });

  it("runs Update from the View Sales Entry dialog", () => {
    const onEdit = vi.fn();
    render(
      <GrabSalesList
        entries={[entry]}
        totals={sumGrabSaleEntries([entry])}
        total={1}
        loading={false}
        error={null}
        {...defaultProps}
        onPrint={vi.fn()}
        onEdit={onEdit}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("row", { name: "View sales entry 11/25/2026" }));
    const dialog = screen.getByRole("dialog", { name: "View Sales Entry" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Update" }));

    expect(onEdit).toHaveBeenCalledWith(entry);
    expect(screen.queryByRole("dialog", { name: "View Sales Entry" })).not.toBeInTheDocument();
  });

  it("runs Delete from the View Sales Entry dialog", () => {
    const onDelete = vi.fn();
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
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole("row", { name: "View sales entry 11/25/2026" }));
    const dialog = screen.getByRole("dialog", { name: "View Sales Entry" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(onDelete).toHaveBeenCalledWith(entry);
    expect(screen.queryByRole("dialog", { name: "View Sales Entry" })).not.toBeInTheDocument();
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

    fireEvent.click(screen.getByRole("row", { name: "View sales entry 11/25/2026" }));
    const dialog = screen.getByRole("dialog", { name: "View Sales Entry" });
    const header = within(dialog).getByRole("heading", { name: "View Sales Entry" }).parentElement;
    const headerItems = header?.querySelectorAll(":scope > div.mt-2 > p");

    expect(headerItems).toHaveLength(2);
    expect(headerItems?.[0]).toHaveTextContent("Greenhills");
    expect(headerItems?.[1]).toHaveTextContent("Address not set");
    expect(header).not.toHaveTextContent("11/25/2026");
    expect(header).not.toHaveTextContent("Date:");
    expect(within(header as HTMLElement).queryByText("Branch")).not.toBeInTheDocument();
    expect(within(header as HTMLElement).queryByText("Address")).not.toBeInTheDocument();
    const salesSection = within(dialog).getByRole("heading", { name: "Sales" }).parentElement;
    const dateRow = salesSection?.children[0];
    expect(dateRow).toHaveTextContent(/^Date: 11\/25\/2026$/);
    expect(dateRow).toHaveClass("border-b", "border-slate-200", "pb-2");
    expect(dateRow?.firstElementChild).toHaveClass("text-base", "font-semibold");
    expect(salesSection?.children[1]).toHaveTextContent("Sales");
    expect(screen.getByText("Greenhills")).toBeInTheDocument();
    expect(screen.getByText("Sales")).toBeInTheDocument();
    expect(screen.getByText("Commission and Earnings")).toBeInTheDocument();
    expect(within(dialog).getByText("Net Sales")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Update" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(dialog).toHaveTextContent("98.00");
    expect(dialog).toHaveTextContent("100.00");
    expect(dialog).toHaveTextContent("83.00");
    expect(dialog).toHaveTextContent("84.00");
    expect(dialog).toHaveTextContent("Earnings plus Adjustments");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "View Sales Entry" })).not.toBeInTheDocument();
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
    expect(rows[0].className).toContain("cursor-pointer");
    expect(rows[0].className.split(" ")).not.toContain("bg-slate-50");
    expect(rows[1].className.split(" ")).toContain("bg-slate-50");
    expect(rows[2].className).toContain("cursor-pointer");
    expect(rows[2].className.split(" ")).not.toContain("bg-slate-50");
  });
});
