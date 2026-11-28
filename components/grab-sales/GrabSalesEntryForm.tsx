"use client";

import { useState } from "react";
import { computeGrabSaleMoney, type GrabSaleEntry, type GrabSaleEntryInput } from "@/lib/grab-sales";

type SaveResult = { ok: true } | { ok: false; error?: string };
const fieldClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const BRANCHES = ["Greenhills", "Shangri-la", "Arya 2", "Magnolia", "Yasuo"] as const;

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type GrabSalesEntryFormProps = {
  onClose: () => void;
  onSave: (input: GrabSaleEntryInput) => Promise<SaveResult>;
  defaultBranch?: string;
  employerId?: number | null;
  initialEntry?: GrabSaleEntry;
};

export function GrabSalesEntryForm({ onClose, onSave, defaultBranch, employerId, initialEntry }: GrabSalesEntryFormProps) {
  const [date, setDate] = useState(initialEntry?.date.slice(0, 10) ?? todayLocal());
  const [numberOfOrders, setNumberOfOrders] = useState(initialEntry ? String(initialEntry.numberOfOrders) : "");
  const [orderValue, setOrderValue] = useState(initialEntry ? String(initialEntry.orderValue) : "");
  const [merchantPromo, setMerchantPromo] = useState(initialEntry ? String(initialEntry.merchantPromo) : "");
  const [adjustments, setAdjustments] = useState(initialEntry ? String(initialEntry.adjustments) : "");
  const [branch, setBranch] = useState(initialEntry?.branch ?? defaultBranch ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const money = computeGrabSaleMoney({
    orderValue: Number(orderValue) || 0,
    merchantPromo: Number(merchantPromo) || 0,
    adjustments: Number(adjustments) || 0,
  });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    const numOrders = Number(numberOfOrders);
    const ov = Number(orderValue);
    const mp = Number(merchantPromo);
    const adj = Number(adjustments);

    if (!Number.isFinite(numOrders) || numOrders < 0 || !Number.isInteger(numOrders)) {
      setMessage("Number of Orders must be a non-negative integer");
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
      setBranch(defaultBranch ?? "");
      onClose();
    } catch (saveError) {
      setMessage(saveError instanceof Error ? saveError.message : "Unable to create sales entry");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="grab-sale-branch" className="mb-1.5 block text-sm font-medium text-slate-700">Branch</label>
          <select
            id="grab-sale-branch"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            className={fieldClass}
          >
            <option value="">Select a branch (optional)</option>
            {BRANCHES.map((branchOption) => (
              <option key={branchOption} value={branchOption}>
                {branchOption}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="grab-sale-date" className="mb-1.5 block text-sm font-medium text-slate-700">Date</label>
          <input
            id="grab-sale-date"
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="grab-sale-orders" className="mb-1.5 block text-sm font-medium text-slate-700">Number of Orders</label>
          <input
            id="grab-sale-orders"
            type="number"
            min="0"
            step="1"
            required
            value={numberOfOrders}
            onChange={(event) => setNumberOfOrders(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="grab-sale-order-value" className="mb-1.5 block text-sm font-medium text-slate-700">Order Value</label>
          <input
            id="grab-sale-order-value"
            type="number"
            min="0"
            step="0.01"
            required
            value={orderValue}
            onChange={(event) => setOrderValue(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="grab-sale-promo" className="mb-1.5 block text-sm font-medium text-slate-700">Merchant Promo</label>
          <input
            id="grab-sale-promo"
            type="number"
            min="0"
            step="0.01"
            value={merchantPromo}
            onChange={(event) => setMerchantPromo(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="grab-sale-adjustments" className="mb-1.5 block text-sm font-medium text-slate-700">Adjustments</label>
          <input
            id="grab-sale-adjustments"
            type="number"
            step="0.01"
            value={adjustments}
            onChange={(event) => setAdjustments(event.target.value)}
            className={fieldClass}
          />
        </div>
      </div>
      <div className="mt-5 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3">
        {[
          { label: "Commission (15%)", value: money.commission },
          { label: "Earnings", value: money.earnings },
          { label: "Total Earnings", value: money.totalEarnings },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-600">{item.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{item.value.toFixed(2)}</p>
          </div>
        ))}
      </div>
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

