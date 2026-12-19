"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { SalesEntryRefundItem } from "@/lib/salesEntry";
import { SalesEntryMoneyInput, salesEntryTotalLabelClass, salesEntryTotalValueClass } from "./SalesEntryFields";

export function SalesEntryRefundDialog({
  refunds,
  onChange,
  total,
  onClose,
}: {
  refunds: SalesEntryRefundItem[];
  onChange: (refunds: SalesEntryRefundItem[]) => void;
  total: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);
  const [error, setError] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);
  const nextId = Math.max(0, ...refunds.map((item) => item.id)) + 1;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (dialogs.item(dialogs.length - 1) !== dialogRef.current) return;
      event.preventDefault();
      closeRef.current();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (adding) nameInputRef.current?.focus();
  }, [adding]);

  function startAdding() {
    setAdding(true);
    setName("");
    setAmount(0);
    setError("");
  }

  function saveRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter the refund name");
      return;
    }
    onChange([...refunds, { id: nextId, name: trimmed, amount }]);
    setAdding(false);
    setName("");
    setAmount(0);
    setError("");
  }

  function updateAmount(id: number, nextAmount: number) {
    onChange(refunds.map((item) => (item.id === id ? { ...item, amount: nextAmount } : item)));
  }

  function removeRefund(id: number) {
    onChange(refunds.filter((item) => item.id !== id));
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        id="sales-entry-refund-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sales-entry-refund-heading"
        tabIndex={-1}
        className="flex max-h-[calc(100dvh-1rem)] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 id="sales-entry-refund-heading" className="text-lg font-semibold text-slate-900">Refunds</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Refunds dialog"
            title="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <XMarkIcon aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-5">
          <section aria-label="Refund list" className="space-y-3 rounded-lg border border-rose-200 bg-rose-50 p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Add refund"
                title="Add refund"
                onClick={startAdding}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-300 bg-white text-rose-900 hover:bg-rose-100"
              >
                <PlusIcon aria-hidden="true" className="h-4 w-4" />
              </button>
              <h3 className="text-sm font-semibold text-rose-900">Refund List</h3>
            </div>
            {refunds.length === 0 && <p className="text-sm text-slate-700">No refunds added.</p>}
            {refunds.map((refund) => (
              <div
                key={refund.id}
                className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-2 gap-y-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_2.5rem]"
              >
                <label htmlFor={`sales-entry-refund-amount-${refund.id}`} className="min-w-0 text-sm font-semibold text-slate-700">
                  {refund.name}
                </label>
                <SalesEntryMoneyInput
                  id={`sales-entry-refund-amount-${refund.id}`}
                  value={refund.amount}
                  className="col-start-1 row-start-2 w-full md:col-start-2 md:row-start-1"
                  onChange={(value) => updateAmount(refund.id, value)}
                />
                <button
                  type="button"
                  aria-label={`Remove ${refund.name} refund`}
                  title={`Remove ${refund.name} refund`}
                  onClick={() => removeRefund(refund.id)}
                  className="col-start-2 row-span-2 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-800 hover:bg-rose-50 md:col-start-3 md:row-span-1"
                >
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4">
                    <path d="m6 6 8 8M14 6 6 14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                  </svg>
                </button>
              </div>
            ))}
            {adding && (
              <form onSubmit={saveRefund} className="space-y-2 rounded-lg border border-rose-200 bg-white p-3">
                <label htmlFor="sales-entry-refund-name" className="block text-sm font-semibold text-slate-700">
                  Refund name
                </label>
                <input
                  ref={nameInputRef}
                  id="sales-entry-refund-name"
                  value={name}
                  maxLength={80}
                  placeholder="e.g. Grab Food"
                  onChange={(event) => setName(event.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
                <label htmlFor="sales-entry-refund-new-amount" className="block text-sm font-semibold text-slate-700">
                  Amount
                </label>
                <SalesEntryMoneyInput id="sales-entry-refund-new-amount" value={amount} onChange={setAmount} />
                {error && <p role="alert" className="text-sm font-medium text-rose-800">{error}</p>}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => { setAdding(false); setError(""); }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#172554] px-3 py-2 text-sm font-semibold text-white hover:bg-blue-900"
                  >
                    Add Refund
                  </button>
                </div>
              </form>
            )}
          </section>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <span className={salesEntryTotalLabelClass}>Refund Total</span>
            <output aria-label="Refund total" className={salesEntryTotalValueClass}>{total}</output>
          </div>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-slate-200 px-4 py-3 sm:px-5">
          <button type="button" onClick={onClose} className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">
            Done
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
