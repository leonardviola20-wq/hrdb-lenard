"use client";

import type { RefObject } from "react";
import { PlusIcon } from "@heroicons/react/24/outline";
import type { SalesEntryCardPayment } from "@/lib/salesEntry";
import { SalesEntryMoneyInput } from "./SalesEntryFields";

export function SalesEntryCardPaymentList({
  payments,
  onAmountChange,
  onRemove,
  onAdd,
  addButtonRef,
}
: {
  payments: SalesEntryCardPayment[];
  onAmountChange: (cardTypeId: number, amount: number) => void;
  onRemove: (cardTypeId: number) => void;
  onAdd: () => void;
  addButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <section aria-label="Card payment list" className="space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
      <div className="flex items-center gap-2">
        <button
          ref={addButtonRef}
          type="button"
          aria-label="Add card payment"
          title="Add card payment"
          aria-haspopup="dialog"
          aria-controls="sales-entry-card-type-selection-dialog"
          onClick={onAdd}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-blue-300 bg-white text-blue-900 hover:bg-blue-100"
        >
          <PlusIcon aria-hidden="true" className="h-4 w-4" />
        </button>
        <h3 className="text-sm font-semibold text-blue-900">Card Payment List</h3>
      </div>
      {payments.length === 0 ? (
        <p className="text-sm text-slate-700">No card payments added.</p>
      ) : (
        payments.map((payment, index) => (
          <div
            key={payment.cardTypeId}
            className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-2 gap-y-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_2.5rem]"
          >
            <label
              htmlFor={`sales-entry-card-amount-${payment.cardTypeId}`}
              className="min-w-0 text-sm font-semibold text-slate-700"
            >
              {payment.cardName ?? `Card ${index + 1}`} Amount
            </label>
            <SalesEntryMoneyInput
              id={`sales-entry-card-amount-${payment.cardTypeId}`}
              value={payment.amount}
              className="col-start-1 row-start-2 w-full md:col-start-2 md:row-start-1"
              onChange={(amount) => onAmountChange(payment.cardTypeId, amount)}
            />
            <button
              type="button"
              aria-label={`Remove ${payment.cardName ?? "card"} collection`}
              title={`Remove ${payment.cardName ?? "card"} collection`}
              onClick={() => onRemove(payment.cardTypeId)}
              className="col-start-2 row-span-2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-800 hover:bg-rose-50 md:col-start-3 md:row-span-1"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                <path d="m6 6 8 8M14 6 6 14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        ))
      )}
    </section>
  );
}
