import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GrabSalesEntryForm } from "./GrabSalesEntryForm";

afterEach(cleanup);

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText("Number of Orders"), { target: { value: "4" } });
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
    expect(screen.getByLabelText("Number of Orders")).toHaveValue(4);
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
    expect(screen.getByLabelText("Number of Orders")).toHaveValue(null);
    expect(screen.getByLabelText("Order Value")).toHaveValue(null);
    expect(onSave).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ merchantPromo: 0 }));
  });

  it("offers a branch dropdown and allows no merchant promo", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const { container } = render(<GrabSalesEntryForm onClose={vi.fn()} onSave={onSave} />);

    expect(screen.getByLabelText("Branch").tagName).toBe("SELECT");
    expect(screen.getByRole("option", { name: "Greenhills" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Shangri-la" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Arya 2" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Magnolia" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Yasuo" })).toBeInTheDocument();

    fillRequiredFields();
    fireEvent.submit(container.querySelector("form")!);

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ merchantPromo: 0 }));
  });

  it("renders entry fields in the intended order", () => {
    const { container } = render(<GrabSalesEntryForm onClose={vi.fn()} onSave={vi.fn()} />);

    const labels = Array.from(container.querySelectorAll("form > div:first-child label"), (label) => label.textContent);

    expect(labels).toEqual([
      "Branch",
      "Date",
      "Number of Orders",
      "Order Value",
      "Merchant Promo",
      "Adjustments",
    ]);
  });
});
