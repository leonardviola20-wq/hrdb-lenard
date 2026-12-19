"use client";

import { useState } from "react";
import { calculateSalesEntry, nextSalesEntryDate, type SalesEntryBranch, type SalesEntryInput } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "../_hooks/useSalesEntryData";
import { SalesEntryBranchHeader } from "./SalesEntryBranchHeader";
import {
  SalesEntryDateField,
  SalesEntrySection,
  salesEntryCardClass,
} from "./SalesEntryFields";
import {
  SalesEntryCollectionsSection,
  SalesEntryDiscountsSection,
  SalesEntrySalesSection,
  SalesEntryTotalsSection,
} from "./SalesEntrySections";

type MoneyField = Exclude<keyof SalesEntryInput, "date" | "employerId" | "branch" | "cardPayments" | "refundItems" | "pax" | "tableCount">;
type SaveResult = { ok: true } | { ok: false; error: string };
const salesEntryNumberFormatter = new Intl.NumberFormat("en-PH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function emptyEntry(
  month: string,
  branch: { employerId: number; name: string },
  existingEntryDates: readonly string[],
): SalesEntryInput {
  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const fallbackDate = month === currentMonth
    ? `${currentMonth}-${String(today.getDate()).padStart(2, "0")}`
    : `${month}-01`;
  return {
    date: nextSalesEntryDate(existingEntryDates) ?? fallbackDate,
    employerId: branch.employerId,
    branch: branch.name,
    grossSales: 0,
    serviceCharge: 0,
    deliveryCharge: 0,
    lessVat: 0,
    grossRefund: 0,
    localTax: 0,
    seniorDiscount: 0,
    pwdDiscount: 0,
    promoDiscount: 0,
    cashTender: 0,
    grabSales: 0,
    cardPayments: [],
    gcashPayment: 0,
    refund: 0,
    refundItems: [],
    vatSales: 0,
    vatCollected: 0,
    vatExempt: 0,
    pax: 0,
    tableCount: 0,
  };
}

export function SalesEntryForm({
  month,
  branch,
  cardTypes,
  initialEntry,
  existingEntryDates = [],
  onClose,
  onSave,
  onDelete,
  onCreateCardType,
}: {
  month: string;
  branch: SalesEntryBranch;
  cardTypes: SalesEntryCardType[];
  initialEntry?: SalesEntryInput;
  existingEntryDates?: readonly string[];
  onClose: () => void;
  onSave: (input: SalesEntryInput) => Promise<SaveResult>;
  onDelete?: () => Promise<SaveResult>;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const [value, setValue] = useState<SalesEntryInput>(() => initialEntry ?? emptyEntry(month, branch, existingEntryDates));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const totals = calculateSalesEntry(value);

  function changeMoney(field: MoneyField, amount: number) {
    setValue((current) => ({ ...current, [field]: amount }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await onSave(value);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save Sales Entry");
    } finally {
      setSaving(false);
    }
  }

  async function deleteEntry() {
    const deleteHandler = onDelete;
    if (!initialEntry || !deleteHandler || !window.confirm("Delete this Sales Entry? This action cannot be undone.")) return;
    setSaving(true);
    setError("");
    try {
      const result = await deleteHandler();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete Sales Entry");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <SalesEntryBranchHeader branch={branch} headingLevel="h3" />
      <SalesEntryDateField
        id="sales-entry-date"
        label="Sales Date"
        value={value.date}
        onChange={(date) => setValue((current) => ({ ...current, date }))}
      />

      <SalesEntrySalesSection value={value} onMoneyChange={changeMoney} />
      <SalesEntryCollectionsSection
        value={value}
        onMoneyChange={changeMoney}
        cardTypes={cardTypes}
        cardPayments={value.cardPayments}
        onCardPaymentsChange={(cardPayments) => setValue((current) => ({ ...current, cardPayments }))}
        onCreateCardType={onCreateCardType}
      />
      <SalesEntryDiscountsSection
        value={value}
        onMoneyChange={changeMoney}
        onRefundItemsChange={(refundItems) => setValue((current) => ({ ...current, refundItems }))}
      />
      <SalesEntryTotalsSection
        value={value}
        onMoneyChange={changeMoney}
        onCountChange={(field, count) => setValue((current) => ({ ...current, [field]: count }))}
      />

      <SalesEntrySection title="Calculated Totals">
        <div className="grid gap-3 md:grid-cols-2">
          <div className={`${salesEntryCardClass} border-blue-200 bg-blue-50`}>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 text-base font-semibold text-slate-700">Gross Receipts</span>
              <span className="shrink-0 whitespace-nowrap text-right text-base font-bold tabular-nums text-slate-900">
                {salesEntryNumberFormatter.format(totals.grossReceipts)}
              </span>
            </div>
          </div>
          <div className={`${salesEntryCardClass} border-emerald-200 bg-emerald-50`}>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 text-base font-semibold text-slate-700">Net Sales</span>
              <span className="shrink-0 whitespace-nowrap text-right text-base font-bold tabular-nums text-slate-900">
                {salesEntryNumberFormatter.format(totals.netSales)}
              </span>
            </div>
          </div>
        </div>
      </SalesEntrySection>
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{error}</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {initialEntry && onDelete && (
          <button
            type="button"
            onClick={() => void deleteEntry()}
            disabled={saving}
            className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50"
          >
            Delete
          </button>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? "Saving..." : initialEntry ? "Update" : "Save Sales Entry"}
          </button>
        </div>
      </div>
    </form>
  );
}
