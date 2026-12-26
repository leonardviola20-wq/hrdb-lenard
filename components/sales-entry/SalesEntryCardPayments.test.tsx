import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { SalesEntryCardPayment } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "@/app/sales-entry/_hooks/useSalesEntryData";
import { describe, expect, it, vi } from "vitest";
import { SalesEntryCardPayments } from "@/app/sales-entry/_components/SalesEntryCardPayments";

function CardPaymentsHarness({
  cardTypes,
  onChange,
  onCreateCardType,
}: {
  cardTypes: SalesEntryCardType[];
  onChange: (payments: SalesEntryCardPayment[]) => void;
  onCreateCardType?: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const [payments, setPayments] = useState<SalesEntryCardPayment[]>([]);

  function updatePayments(nextPayments: SalesEntryCardPayment[]) {
    onChange(nextPayments);
    setPayments(nextPayments);
  }

  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <SalesEntryCardPayments
      cardTypes={cardTypes}
      payments={payments}
      onChange={updatePayments}
      total={`₱${total.toFixed(2)}`}
      onCreateCardType={onCreateCardType ?? (async (name) => ({ ok: true, cardType: { id: 99, name } }))}
    />
  );
}

describe("SalesEntryCardPayments", () => {
  it("adds a confirmed card to the highlighted list for amount entry", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }]} onChange={onChange} />);

    const cardLink = screen.getByRole("button", { name: "Card" });
    expect(cardLink).toHaveAttribute("aria-haspopup", "dialog");
    expect(cardLink).toHaveClass("text-left", "underline");
    expect(cardLink).not.toHaveClass("text-right");
    expect(screen.getByLabelText("Card payment total")).toHaveTextContent("0.00");
    expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument();

    await user.click(cardLink);
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    expect(dialog).toHaveClass("max-w-md");
    expect(within(dialog).getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(within(dialog).getByText("No card payments added.")).toBeInTheDocument();

    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    const cardSelect = within(selectorDialog).getByRole("combobox", { name: "Card type" });
    expect(cardSelect).toHaveFocus();
    expect(cardSelect).toHaveValue("1");
    expect(within(cardSelect).getAllByRole("option")).toHaveLength(1);
    await user.keyboard("{Enter}");

    const addCardButton = within(dialog).getByRole("button", { name: "Add card payment" });
    const paymentListRegion = within(dialog).getByRole("region", { name: "Card payment list" });
    expect(paymentListRegion).toContainElement(addCardButton);
    expect(addCardButton).toHaveTextContent("");

    const pendingPayment = { cardTypeId: 1, cardName: "Visa", amount: 0 };
    expect(onChange).toHaveBeenLastCalledWith([pendingPayment]);
    expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    const paymentList = within(dialog).getByRole("region", { name: "Card payment list" });
    expect(paymentList).toHaveClass("bg-blue-50", "border-blue-200");
    expect(within(paymentList).getByRole("heading", { name: "Card Payment List" })).toBeInTheDocument();

    const amountInput = within(paymentList).getByLabelText("Visa Amount");
    expect(amountInput).toHaveClass("row-start-2", "md:row-start-1");
    await user.clear(amountInput);
    await user.type(amountInput, "123.45");
    const payment = { cardTypeId: 1, cardName: "Visa", amount: 123.45 };
    expect(onChange).toHaveBeenLastCalledWith([payment]);
    expect(screen.getByLabelText("Card payment total")).toHaveTextContent("123.45");

    const removeButton = within(paymentList).getByRole("button", { name: "Remove Visa collection" });
    expect(removeButton).not.toHaveTextContent("Remove");
    expect(removeButton).toHaveClass("row-span-2", "md:row-span-1");
    expect(within(dialog).getByRole("button", { name: "Add card payment" })).toBeEnabled();
    expect(within(dialog).getByText("All saved card types are already in this entry.")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Add card payment" }));
    const emptySelectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(emptySelectorDialog).queryByRole("combobox", { name: "Card type" })).not.toBeInTheDocument();
    expect(within(emptySelectorDialog).getByText("Card not on the list?")).toBeInTheDocument();
    await user.click(within(emptySelectorDialog).getByRole("button", { name: "Close Select Card Type dialog" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument());

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument();
  });

  it("adds the selected card with Enter focus-first and moves focus to the amount", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }, { id: 2, name: "Mastercard" }]} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).queryByRole("button", { name: "Confirm" })).not.toBeInTheDocument();
    const cardSelect = within(selectorDialog).getByRole("combobox", { name: "Card type" });
    expect(cardSelect).toHaveFocus();
    expect(within(cardSelect).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Visa",
      "Mastercard",
    ]);

    await user.selectOptions(cardSelect, "2");
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith([{ cardTypeId: 2, cardName: "Mastercard", amount: 0 }]);
    expect(within(dialog).getByLabelText("Mastercard Amount")).toHaveFocus();
    expect(within(dialog).getByLabelText("Mastercard Amount")).toHaveValue("");
  });

  it("adds a new card type from the selector popup and puts it in the payment list", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const createCardType = vi.fn().mockResolvedValue({ ok: true, cardType: { id: 7, name: "JCB" } });
    const cardTypes: SalesEntryCardType[] = [{ id: 1, name: "Visa" }];
    render(
      <SalesEntryCardPayments
        cardTypes={cardTypes}
        payments={[]}
        onChange={onChange}
        total="₱0.00"
        onCreateCardType={createCardType}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Card" }));
    await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByText("Card not on the list?")).toBeInTheDocument();
    await user.click(within(selectorDialog).getByRole("button", { name: "Add Card" }));
    const nameInput = within(selectorDialog).getByLabelText("New card type name");
    await user.type(nameInput, "JCB");
    await user.click(within(selectorDialog).getByRole("button", { name: "Save & Add" }));

    await vi.waitFor(() => expect(createCardType).toHaveBeenCalledWith("JCB"));
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument());
    expect(onChange).toHaveBeenLastCalledWith([{ cardTypeId: 7, cardName: "JCB", amount: 0 }]);
  });

  it("keeps the Add Card form outside the Sales Entry form and prevents parent submission", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onOuterSubmit = vi.fn();
    const createCardType = vi.fn().mockResolvedValue({
      ok: true,
      cardType: { id: 8, name: "JCB" },
    } satisfies SalesEntryCreateCardTypeResult);

    render(
      <form
        aria-label="Sales Entry form"
        onSubmit={(event) => {
          event.preventDefault();
          onOuterSubmit();
        }}
      >
        <CardPaymentsHarness cardTypes={[]} onChange={onChange} onCreateCardType={createCardType} />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Card" }));
    const paymentDialog = await screen.findByRole("dialog", { name: "Card Payments" });
    await user.click(within(paymentDialog).getByRole("button", { name: "Add card payment" }));
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    await user.click(within(selectorDialog).getByRole("button", { name: "Add Card" }));

    const outerForm = screen.getByRole("form", { name: "Sales Entry form" });
    expect(outerForm.contains(selectorDialog.querySelector("form"))).toBe(false);

    await user.type(within(selectorDialog).getByLabelText("New card type name"), "JCB");
    await user.click(within(selectorDialog).getByRole("button", { name: "Save & Add" }));

    await vi.waitFor(() => expect(createCardType).toHaveBeenCalledWith("JCB"));
    expect(onChange).toHaveBeenLastCalledWith([{ cardTypeId: 8, cardName: "JCB", amount: 0 }]);
    expect(onOuterSubmit).not.toHaveBeenCalled();
  });

  it("shows the API error inside the new card form when saving fails", async () => {
    const user = userEvent.setup();
    const createCardType = vi.fn().mockResolvedValue({ ok: false, error: "Card type already exists." } satisfies SalesEntryCreateCardTypeResult);
    render(
      <SalesEntryCardPayments
        cardTypes={[]}
        payments={[]}
        onChange={vi.fn()}
        total="₱0.00"
        onCreateCardType={createCardType}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    await user.click(within(dialog).getByRole("button", { name: "Add card payment" }));
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    await user.click(within(selectorDialog).getByRole("button", { name: "Add Card" }));
    await user.type(within(selectorDialog).getByLabelText("New card type name"), "Visa");
    await user.click(within(selectorDialog).getByRole("button", { name: "Save & Add" }));

    expect(await within(selectorDialog).findByRole("alert")).toHaveTextContent("Card type already exists.");
    expect(within(selectorDialog).getByLabelText("New card type name")).toBeInTheDocument();
  });

  it("discards a newly confirmed card if its amount is unfinished when the dialog closes", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }]} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByRole("combobox", { name: "Card type" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(within(dialog).getByLabelText("Visa Amount")).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith([{ cardTypeId: 1, cardName: "Visa", amount: 0 }]);

    await user.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument();
  });

  it("opens Select Card Type directly on Card open, returns to + after adding, and disables Enter inside Card Payments", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <form aria-label="Sales Entry form" onSubmit={(event) => event.preventDefault()}>
        <input aria-label="Gross Sales" />
        <CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }]} onChange={onChange} />
      </form>,
    );

    const cardLink = screen.getByRole("button", { name: "Card" });
    cardLink.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByRole("combobox", { name: "Card type" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    const amountInput = within(dialog).getByLabelText("Visa Amount");
    expect(amountInput).toHaveFocus();
    const addCardButton = within(dialog).getByRole("button", { name: "Add card payment" });

    await user.clear(amountInput);
    await user.type(amountInput, "100");
    expect(amountInput).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: "Select Card Type" })).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith([{ cardTypeId: 1, cardName: "Visa", amount: 100 }]);
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument());
    expect(amountInput).toHaveFocus();
    expect(addCardButton).not.toHaveFocus();
  });

  it("moves focus from the card amount to Done on Tab and to GCash Payment after Done", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }]} onChange={vi.fn()} />
        <input id="sales-entry-gcash" aria-label="GCash Payment" />
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByRole("combobox", { name: "Card type" })).toHaveFocus();
    await user.keyboard("{Enter}");
    const amountInput = within(dialog).getByLabelText("Visa Amount");
    expect(amountInput).toHaveFocus();
    await user.tab();
    const doneButton = within(dialog).getByRole("button", { name: "Done" });
    expect(doneButton).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole("button", { name: "Close Card Payments dialog" })).toHaveFocus();
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Enter}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument());
    expect(screen.getByLabelText("GCash Payment")).toHaveFocus();
  });

  it("returns focus to the last card amount when Select Card Type is dismissed, so Tab reaches Done", async () => {
    const user = userEvent.setup();
    render(<CardPaymentsHarness cardTypes={[{ id: 1, name: "Visa" }, { id: 2, name: "Mastercard" }]} onChange={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    await screen.findByRole("dialog", { name: "Select Card Type" });
    await user.keyboard("{Enter}");
    const visaAmount = within(dialog).getByLabelText("Visa Amount");
    expect(visaAmount).toHaveFocus();

    // Reopen Select Card Type from the amount input and close it without adding.
    await user.keyboard("{Enter}");
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    await user.click(within(selectorDialog).getByRole("button", { name: "Close Select Card Type dialog" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument());
    expect(visaAmount).toHaveFocus();

    await user.tab();
    expect(within(dialog).getByRole("button", { name: "Done" })).toHaveFocus();
  });

  it("opens Card Payments only (not Select Card Type) when the entry already has a card payment", async () => {
    const user = userEvent.setup();
    render(
      <SalesEntryCardPayments
        cardTypes={[{ id: 1, name: "Visa" }, { id: 2, name: "Mastercard" }]}
        payments={[{ cardTypeId: 1, cardName: "Visa", amount: 100 }]}
        onChange={vi.fn()}
        total="₱100.00"
        onCreateCardType={async (name) => ({ ok: true, cardType: { id: 99, name } })}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Card" }));
    const dialog = await screen.findByRole("dialog", { name: "Card Payments" });
    expect(within(dialog).getByLabelText("Visa Amount")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Add card payment" })).toHaveFocus();

    await user.click(within(dialog).getByRole("button", { name: "Add card payment" }));
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByRole("combobox", { name: "Card type" })).toHaveFocus();
  });
});
