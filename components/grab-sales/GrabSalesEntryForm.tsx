"use client";

import { useState } from "react";
import { computeGrabSaleMoney, computeNetSales, type GrabSaleEntry, type GrabSaleEntryInput } from "@/lib/grab-sales";
import { GrabSalesEntrySalesCard } from "./_components/GrabSalesEntrySalesCard";

type SaveResult = { ok: true } | { ok: false; error?: string };
const fieldClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const dateFieldClass =
  "h-10 w-44 max-w-full border-0 border-b border-slate-300 bg-transparent px-1 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type GrabSalesEntryFormProps = {
  onClose: () => void;
  onSave: (input: GrabSaleEntryInput) => Promise<SaveResult>;
  defaultBranch?: string;
  branchAddress?: string | null;
  resolveBranchAddress?: (branch: string | null) => string | null;
  employerId?: number | null;
  initialEntry?: GrabSaleEntry;
};

export function GrabSalesEntryForm({ onClose, onSave, defaultBranch, branchAddress, resolveBranchAddress, employerId, initialEntry }: GrabSalesEntryFormProps) {
  const [date, setDate] = useState(initialEntry?.date.slice(0, 10) ?? todayLocal());
  const [numberOfOrders, setNumberOfOrders] = useState(initialEntry ? String(initialEntry.numberOfOrders) : "");
  const [orderValue, setOrderValue] = useState(initialEntry ? String(initialEntry.orderValue) : "");
  const [merchantPromo, setMerchantPromo] = useState(initialEntry ? String(initialEntry.merchantPromo) : "");
  const [adjustments, setAdjustments] = useState(initialEntry ? String(initialEntry.adjustments) : "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const branch = initialEntry?.branch ?? defaultBranch ?? "";

  const money = computeGrabSaleMoney({
    orderValue: Number(orderValue) || 0,
    merchantPromo: Number(merchantPromo) || 0,
    adjustments: Number(adjustments) || 0,
  });
  const netSales = computeNetSales(Number(orderValue) || 0, Number(merchantPromo) || 0);
  const resolvedBranchAddress = resolveBranchAddress
    ? resolveBranchAddress(branch || null)
    : branchAddress ?? null;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    const numOrders = Number(numberOfOrders);
    const ov = Number(orderValue);
    const mp = Number(merchantPromo);
    const adj = Number(adjustments);

    if (!Number.isFinite(numOrders) || numOrders < 0 || !Number.isInteger(numOrders)) {
      setMessage("# Orders must be a non-negative integer");
      return;
    }
    if (!Number.isFinite(ov) || ov < 0) {
      setMessage("Order Value must be a non-negative number");
      return;
    }
    if (!Number.isFinite(mp) || mp < 0) {
      setMessage("Merchant Promo must be a non-negative number");
      return;
    }
    if (!Number.isFinite(adj)) {
      setMessage("Adjustments must be a number");
      return;
    }

    setSaving(true);
    try {
      const result = await onSave({
        date,
        numberOfOrders: Math.trunc(numOrders),
        orderValue: ov,
        merchantPromo: mp,
        adjustments: adj,
        branch: branch || null,
        employerId: employerId ?? null,
      });
      if (!result.ok) {
        setMessage(result.error || "Unable to create sales entry");
        return;
      }
      setNumberOfOrders("");
      setOrderValue("");
      setMerchantPromo("");
      setAdjustments("");
      onClose();
    } catch (saveError) {
      setMessage(saveError instanceof Error ? saveError.message : "Unable to create sales entry");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-5">
      <section aria-label="Sales entry scope" className="mb-4">
        <div className="space-y-3">
          <div className="border-b border-slate-300 pb-3">
            <span className="sr-only">Branch Name:</span>
            <p className="text-lg font-semibold text-slate-900">
              {branch || "No branch selected"}
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {resolvedBranchAddress?.trim() || "Address not set"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="grab-sale-date" className="text-sm font-semibold text-slate-700">Select Date:</label>
            <input
              id="grab-sale-date"
              type="date"
              required
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={dateFieldClass}
            />
          </div>
        </div>
      </section>
      <GrabSalesEntrySalesCard
        fieldClass={fieldClass}
        numberOfOrders={numberOfOrders}
        orderValue={orderValue}
        merchantPromo={merchantPromo}
        adjustments={adjustments}
        onNumberOfOrdersChange={setNumberOfOrders}
        onOrderValueChange={setOrderValue}
        onMerchantPromoChange={setMerchantPromo}
        onAdjustmentsChange={setAdjustments}
        netSales={netSales}
        commission={money.commission}
        earnings={money.earnings}
        totalEarnings={money.totalEarnings}
      />
      <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#172554] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : initialEntry ? "Save changes" : "Add entry"}
        </button>
      </div>
      {message && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {message}
        </p>
      )}
    </form>
  );
}

