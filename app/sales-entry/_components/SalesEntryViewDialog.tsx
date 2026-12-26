"use client";

import { useEffect, useRef, useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import {
  calculateSalesEntry,
  type SalesEntryBranch,
  type SalesEntryInput,
} from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult, SalesEntryRecord } from "../_hooks/useSalesEntryData";
import { SalesEntryBranchHeader } from "./SalesEntryBranchHeader";
import { SalesEntryDialog } from "./SalesEntryDialog";
import { salesEntryCardClass, salesEntryColumnRowClass, SalesEntrySection } from "./SalesEntryFields";

type SaveResult = { ok: true } | { ok: false; error: string };

const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const plainNumber = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${month}/${day}/${year}`;
}

function ViewRow({ label, value, valueClassName }: { label: string; value: string; valueClassName?: string }) {
  return (
    <>
      <span className="min-w-0 text-sm font-semibold text-slate-700">{label}</span>
      <span className={`min-w-0 break-words text-right text-sm font-semibold tabular-nums text-slate-900${valueClassName ? ` ${valueClassName}` : ""}`}>
        {value}
      </span>
    </>
  );
}

function ViewSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <SalesEntrySection title={title}>
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">{children}</div>
    </SalesEntrySection>
  );
}

export function SalesEntryViewDialog({
  entry,
  branch,
  cardTypes,
  existingEntryDates,
  month,
  onClose,
  onSave,
  onDelete,
  onCreateCardType,
}: {
  entry: SalesEntryRecord;
  branch: SalesEntryBranch;
  cardTypes: SalesEntryCardType[];
  existingEntryDates: readonly string[];
  month: string;
  onClose: () => void;
  onSave: (input: SalesEntryInput, id: number) => Promise<SaveResult>;
  onDelete: (id: number) => Promise<SaveResult>;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const totals = calculateSalesEntry(entry);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (dialogs.item(dialogs.length - 1) !== dialogRef.current) return;
      event.preventDefault();
      onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function deleteEntry() {
    if (!window.confirm("Delete this Sales Entry? This action cannot be undone.")) return;
    setDeleting(true);
    setError("");
    try {
      const result = await onDelete(entry.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete Sales Entry");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sales-entry-view-heading"
          tabIndex={-1}
          className="flex max-h-[calc(100dvh-1rem)] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <h2 id="sales-entry-view-heading" className="text-lg font-semibold text-slate-900">
              View Sales
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close View Sales dialog"
              title="Close"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <XMarkIcon aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
            <SalesEntryBranchHeader branch={branch} headingLevel="h3" />

            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-900">
              <span className="font-semibold text-slate-700">Sales Date</span>
              <span className="font-semibold tabular-nums text-slate-900">{formatDate(entry.date)}</span>
              <span className="ml-auto flex items-center gap-3">
                <span className="font-semibold text-slate-700">Tip</span>
                <span className="font-semibold tabular-nums text-slate-900">{currency.format(entry.tip)}</span>
              </span>
            </div>

            <div className="space-y-4">
              <ViewSection title="Gross Sales">
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Gross Sales" value={currency.format(entry.grossSales)} valueClassName="md:col-span-3" />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Service Charge" value={currency.format(entry.serviceCharge)} />
                  <ViewRow label="Delivery Charge" value={currency.format(entry.deliveryCharge)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Less VAT" value={currency.format(entry.lessVat)} />
                  <ViewRow label="Plus Local Tax" value={currency.format(entry.localTax)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Less Gross Refund" value={currency.format(entry.grossRefund)} />
                  <ViewRow label="Less Discount" value={currency.format(totals.discounts)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Gross Receipts" value={currency.format(totals.grossReceipts)} valueClassName="md:col-span-3" />
                </div>
              </ViewSection>

              <ViewSection title="Collections">
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Cash Tender" value={currency.format(entry.cashTender)} />
                  <ViewRow label="Grab Sales" value={currency.format(entry.grabSales)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Card" value={currency.format(totals.cards)} />
                </div>
                {entry.cardPayments.length > 0 && (
                  <ul aria-label="Card payment breakdown" className="space-y-1 rounded-lg border border-blue-200 bg-blue-50 p-2 text-sm text-slate-900">
                    {entry.cardPayments.map((payment) => (
                      <li key={payment.cardTypeId} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 font-semibold text-slate-700">{payment.cardName ?? `Card ${payment.cardTypeId}`}</span>
                        <span className="min-w-0 text-right tabular-nums">{currency.format(payment.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="GCash Payment" value={currency.format(entry.gcashPayment)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Total Collection" value={currency.format(totals.totalCollection)} valueClassName="md:col-span-3" />
                </div>
              </ViewSection>

              <ViewSection title="Discounts & Refund">
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Senior" value={currency.format(entry.seniorDiscount)} />
                  <ViewRow label="Promo" value={currency.format(entry.promoDiscount)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="PWD" value={currency.format(entry.pwdDiscount)} />
                  <ViewRow label="Refund" value={currency.format(totals.refunds)} />
                </div>
                {entry.refundItems.length > 0 && (
                  <ul aria-label="Refund breakdown" className="space-y-1 rounded-lg border border-rose-200 bg-rose-50 p-2 text-sm text-slate-900">
                    {entry.refundItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3">
                        <span className="min-w-0 font-semibold text-slate-700">{item.name}</span>
                        <span className="min-w-0 whitespace-nowrap text-right tabular-nums">{currency.format(item.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="Total Discounts" value={currency.format(totals.discounts)} valueClassName="md:col-span-3" />
                </div>
              </ViewSection>

              <ViewSection title="Totals">
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="VAT Sales" value={currency.format(entry.vatSales)} />
                  <ViewRow label="Total Number of Pax" value={String(entry.pax)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="VAT Collected" value={currency.format(entry.vatCollected)} />
                  <ViewRow label="Table Count" value={String(entry.tableCount)} />
                </div>
                <div className={salesEntryColumnRowClass}>
                  <ViewRow label="VAT Exempt" value={currency.format(entry.vatExempt)} />
                  <ViewRow label="Average Sales per Pax" value={plainNumber.format(totals.averageSalesPerPax)} />
                </div>
              </ViewSection>

              <SalesEntrySection title="Calculated Totals">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className={`${salesEntryCardClass} border-blue-200 bg-blue-50`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 text-base font-semibold text-slate-700">Gross Receipts</span>
                      <span className="shrink-0 whitespace-nowrap text-right text-base font-bold tabular-nums text-slate-900">
                        {currency.format(totals.grossReceipts)}
                      </span>
                    </div>
                  </div>
                  <div className={`${salesEntryCardClass} border-emerald-200 bg-emerald-50`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 text-base font-semibold text-slate-700">Net Sales</span>
                      <span className="shrink-0 whitespace-nowrap text-right text-base font-bold tabular-nums text-slate-900">
                        {currency.format(totals.netSales)}
                      </span>
                    </div>
                  </div>
                </div>
              </SalesEntrySection>
            </div>

            {error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{error}</p>}

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={() => void deleteEntry()}
                disabled={deleting}
                className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={deleting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
              >
                Edit
              </button>
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <SalesEntryDialog
          month={month}
          branch={branch}
          cardTypes={cardTypes}
          initialEntry={entry}
          existingEntryDates={existingEntryDates}
          onClose={() => setEditing(false)}
          onSave={async (input) => {
            const result = await onSave(input, entry.id);
            if (result.ok) onClose();
            return result;
          }}
          onDelete={(id) => onDelete(id)}
          onCreateCardType={onCreateCardType}
        />
      )}
    </>
  );
}
