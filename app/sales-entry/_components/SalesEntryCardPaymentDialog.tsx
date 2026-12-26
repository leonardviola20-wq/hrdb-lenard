"use client";

import { useEffect, useRef, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { SalesEntryCardPayment } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "../_hooks/useSalesEntryData";
import { SalesEntryCardPaymentList } from "./SalesEntryCardPaymentList";
import { SalesEntryCardTypeSelectorDialog } from "./SalesEntryCardTypeSelectorDialog";
import { salesEntryTotalLabelClass, salesEntryTotalValueClass } from "./SalesEntryFields";

export function SalesEntryCardPaymentDialog({
  cardTypes,
  payments,
  onChange,
  total,
  onClose,
  onCreateCardType,
}: {
  cardTypes: SalesEntryCardType[];
  payments: SalesEntryCardPayment[];
  onChange: (payments: SalesEntryCardPayment[]) => void;
  total: string;
  onClose: () => void;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const doneButtonRef = useRef<HTMLButtonElement>(null);
  const closeDialogRef = useRef(onClose);
  const hasAvailableCardTypes = cardTypes.some((card) => !payments.some((payment) => payment.cardTypeId === card.id));
  const openSelectionOnMount = payments.length === 0 && hasAvailableCardTypes;
  const [selectionOpen, setSelectionOpen] = useState(openSelectionOnMount);
  const [newCardIds, setNewCardIds] = useState<Set<number>>(() => new Set());
  const [unfinishedCardIds, setUnfinishedCardIds] = useState<Set<number>>(() => new Set());
  const focusNextPaymentIdRef = useRef<number | null>(null);
  const selectionDismissedRef = useRef(false);
  const wasSelectionOpenRef = useRef(false);
  const paymentCountRef = useRef(payments.length);
  const availableCardTypes = cardTypes.filter((card) => !payments.some((payment) => payment.cardTypeId === card.id));
  const focusAddButtonOnMountRef = useRef(!openSelectionOnMount);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (focusAddButtonOnMountRef.current) addButtonRef.current?.focus();
    const restoreOnClose = () => {
      const gcashInput = document.getElementById("sales-entry-gcash");
      if (gcashInput instanceof HTMLInputElement && !gcashInput.disabled) gcashInput.focus();
      else previousFocus?.focus();
    };

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (dialogs.item(dialogs.length - 1) !== dialogRef.current) return;
      event.preventDefault();
      closeDialogRef.current();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      restoreOnClose();
    };
  }, []);

  useEffect(() => {
    const wasOpen = wasSelectionOpenRef.current;
    wasSelectionOpenRef.current = selectionOpen;
    if (selectionOpen || !wasOpen) return;
    if (selectionDismissedRef.current) {
      selectionDismissedRef.current = false;
      const lastPayment = payments[payments.length - 1];
      const lastAmount = lastPayment ? document.getElementById(`sales-entry-card-amount-${lastPayment.cardTypeId}`) : null;
      if (lastAmount instanceof HTMLInputElement) {
        lastAmount.focus();
        return;
      }
    }
    addButtonRef.current?.focus();
  }, [selectionOpen, payments]);

  useEffect(() => {
    closeDialogRef.current = closeDialog;
  });

  useEffect(() => {
    if (payments.length <= paymentCountRef.current) return;
    paymentCountRef.current = payments.length;
    const targetId = focusNextPaymentIdRef.current;
    focusNextPaymentIdRef.current = null;
    if (targetId === null) return;
    const input = document.getElementById(`sales-entry-card-amount-${targetId}`);
    if (input instanceof HTMLInputElement) {
      input.focus();
      input.select();
    }
  }, [payments]);

  function addCardToList(cardType: SalesEntryCardType) {
    if (payments.some((payment) => payment.cardTypeId === cardType.id)) return;
    setNewCardIds((current) => new Set(current).add(cardType.id));
    setUnfinishedCardIds((current) => new Set(current).add(cardType.id));
    focusNextPaymentIdRef.current = cardType.id;
    onChange([...payments, { cardTypeId: cardType.id, cardName: cardType.name, amount: 0 }]);
    selectionDismissedRef.current = false;
    setSelectionOpen(false);
  }

  function closeSelection() {
    selectionDismissedRef.current = true;
    setSelectionOpen(false);
  }

  function updatePaymentAmount(cardTypeId: number, amount: number) {
    onChange(payments.map((payment) => payment.cardTypeId === cardTypeId ? { ...payment, amount } : payment));
    if (!newCardIds.has(cardTypeId)) return;
    setUnfinishedCardIds((current) => {
      const next = new Set(current);
      if (amount > 0) next.delete(cardTypeId);
      else next.add(cardTypeId);
      return next;
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Tab") {
      const target = event.target;
      if (!event.shiftKey && target instanceof HTMLInputElement && target.id.startsWith("sales-entry-card-amount-")) {
        event.preventDefault();
        doneButtonRef.current?.focus();
        return;
      }
      const dialog = dialogRef.current;
      if (dialog) {
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((element) => element.tabIndex >= 0 && !element.hasAttribute("readonly"));
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!event.shiftKey && target === last) {
          event.preventDefault();
          first.focus();
          return;
        }
        if (event.shiftKey && (target === first || target === dialog)) {
          event.preventDefault();
          last.focus();
          return;
        }
      }
      return;
    }
    if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.id.startsWith("sales-entry-card-amount-")) return;
    event.preventDefault();
    setSelectionOpen(true);
  }

  function removePayment(cardTypeId: number) {
    onChange(payments.filter((payment) => payment.cardTypeId !== cardTypeId));
    setNewCardIds((current) => {
      const next = new Set(current);
      next.delete(cardTypeId);
      return next;
    });
    setUnfinishedCardIds((current) => {
      const next = new Set(current);
      next.delete(cardTypeId);
      return next;
    });
  }

  function closeDialog() {
    if (unfinishedCardIds.size > 0) {
      onChange(payments.filter((payment) => !unfinishedCardIds.has(payment.cardTypeId)));
    }
    setUnfinishedCardIds(new Set());
    onClose();
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <div
          ref={dialogRef}
          id="sales-entry-card-payment-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sales-entry-card-payment-heading"
          tabIndex={-1}
          onKeyDown={handleKeyDown}
          className="flex max-h-[calc(100dvh-1rem)] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <h2 id="sales-entry-card-payment-heading" className="text-lg font-semibold text-slate-900">
              Card Payments
            </h2>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="Close Card Payments dialog"
              title="Close"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <XMarkIcon aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
            <SalesEntryCardPaymentList
              payments={payments}
              onAmountChange={updatePaymentAmount}
              onRemove={removePayment}
              onAdd={() => setSelectionOpen(true)}
              addButtonRef={addButtonRef}
            />
            {availableCardTypes.length === 0 && (
              <p className="text-sm text-slate-700">
                {cardTypes.length === 0
                  ? "No saved card types are available. Add one with the Cards toolbar action."
                  : "All saved card types are already in this entry."}
              </p>
            )}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <span className={salesEntryTotalLabelClass}>Card Payment Total</span>
              <output aria-label="Card payments subtotal" className={salesEntryTotalValueClass}>{total}</output>
            </div>
          </div>
          <footer className="flex shrink-0 justify-end border-t border-slate-200 px-4 py-3 sm:px-5">
            <button
              ref={doneButtonRef}
              type="button"
              onClick={closeDialog}
              className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
            >
              Done
            </button>
          </footer>
        </div>
      </div>
      {selectionOpen && (
        <SalesEntryCardTypeSelectorDialog
          cardTypes={availableCardTypes}
          onConfirm={addCardToList}
          onClose={closeSelection}
          onCreateCardType={onCreateCardType}
        />
      )}
    </>
  );
}
