"use client";

import { useState } from "react";
import type { SalesEntryCardPayment } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "../_hooks/useSalesEntryData";
import { SalesEntryCardPaymentDialog } from "./SalesEntryCardPaymentDialog";
import { salesEntryColumnLabelClass } from "./SalesEntryFields";

export function SalesEntryCardPayments({
  cardTypes,
  payments,
  onChange,
  total,
  onCreateCardType,
}: {
  cardTypes: SalesEntryCardType[];
  payments: SalesEntryCardPayment[];
  onChange: (payments: SalesEntryCardPayment[]) => void;
  total: string;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-controls="sales-entry-card-payment-dialog"
        aria-expanded={open}
        data-keyboard-enter="true"
        onClick={() => setOpen(true)}
        className={`${salesEntryColumnLabelClass} w-fit cursor-pointer text-left text-blue-800 underline decoration-blue-800 underline-offset-2 hover:text-blue-900`}
      >
        Card
      </button>
      <output
        aria-label="Card payment total"
        className="flex h-10 min-w-0 items-center justify-end rounded-lg border border-slate-300 bg-slate-50 px-3 text-lg font-bold tabular-nums text-slate-900"
      >
        {total}
      </output>
      {open && (
        <SalesEntryCardPaymentDialog
          cardTypes={cardTypes}
          payments={payments}
          onChange={onChange}
          total={total}
          onClose={() => setOpen(false)}
          onCreateCardType={onCreateCardType}
        />
      )}
    </>
  );
}
