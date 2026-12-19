"use client";

import { useState } from "react";
import type { SalesEntryRefundItem } from "@/lib/salesEntry";
import { SalesEntryRefundDialog } from "./SalesEntryRefundDialog";
import { salesEntryColumnLabelClass } from "./SalesEntryFields";

export function SalesEntryRefunds({
  refunds,
  onChange,
  total,
}: {
  refunds: SalesEntryRefundItem[];
  onChange: (refunds: SalesEntryRefundItem[]) => void;
  total: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls="sales-entry-refund-dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`${salesEntryColumnLabelClass} w-fit cursor-pointer text-left text-blue-800 underline decoration-blue-800 underline-offset-2 hover:text-blue-900`}
      >
        Refund
      </button>
      <output
        aria-label="Refund total"
        className="flex h-10 min-w-0 items-center justify-end rounded-lg border border-slate-300 bg-slate-50 px-3 text-lg font-bold tabular-nums text-slate-900"
      >
        {total}
      </output>
      {open && (
        <SalesEntryRefundDialog
          refunds={refunds}
          onChange={onChange}
          total={total}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
