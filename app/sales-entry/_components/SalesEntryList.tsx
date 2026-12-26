"use client";

import ScrollableListTable from "@/components/ui/ScrollableListTable";
import type { SalesEntryRecord } from "../_hooks/useSalesEntryData";

const amountFormat = new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cell = "min-w-0 px-2 py-3 tabular-nums md:px-3";
const footerCell = "min-w-0 px-2 py-2 tabular-nums md:px-3";
const mobileHidden = "hidden md:block";
const compactHidden = "hidden sm:block";
const mdHiddenBelowXl = "hidden md:block xl:hidden";
const wideOnly = "hidden xl:block";
const grossReceiptsVisibility = "md:hidden xl:block";
const listGrid = [
  "grid",
  "grid-cols-[6rem_repeat(2,minmax(0,1fr))]",
  "sm:grid-cols-[5.5rem_repeat(4,minmax(0,1fr))]",
  "md:grid-cols-[6.5rem_repeat(5,minmax(0,1fr))]",
  "xl:grid-cols-[7rem_repeat(12,minmax(0,1fr))]",
].join(" ");
const columnColor = {
  date: "text-black",
  collections: "text-black",
  cash: "text-black",
  card: "text-black",
  grab: "text-black",
  discounts: "text-black",
  vat: "text-black",
  sales: "text-black",
  receipts: "text-black",
  serviceCharge: "text-black",
  tip: "text-black",
} as const;
const columnBg = {
  date: "bg-slate-50",
  collections: "bg-emerald-50",
  cash: "bg-emerald-50",
  card: "bg-blue-50",
  grab: "bg-amber-50",
  discounts: "bg-rose-50",
  vat: "bg-indigo-50",
  sales: "bg-violet-50",
  receipts: "bg-sky-50",
  serviceCharge: "bg-teal-50",
  tip: "bg-pink-50",
} as const;

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${month}/${day}/${year}`;
}

function cents(value: number) {
  return Math.round(value * 100);
}

function formatCents(value: number) {
  return amountFormat.format(value / 100);
}

function rowValues(entry: SalesEntryRecord) {
  const cash = cents(entry.cashTender) + cents(entry.gcashPayment);
  const card = cents(entry.cards);
  const grab = cents(entry.grabSales);
  return {
    grossSales: cents(entry.grossSales),
    netSales: cents(entry.netSales),
    grossReceipts: cents(entry.grossReceipts),
    serviceCharge: cents(entry.serviceCharge),
    tip: cents(entry.tip),
    cash,
    card,
    grab,
    collections: cash + card + grab,
    discounts: cents(entry.seniorDiscount) + cents(entry.pwdDiscount),
    vatSales: cents(entry.vatSales),
    vatCollected: cents(entry.vatCollected),
    vatExempt: cents(entry.vatExempt),
  };
}

export function SalesEntryList({
  entries,
  loading,
  onEdit,
}: {
  entries: SalesEntryRecord[];
  loading: boolean;
  onEdit: (entry: SalesEntryRecord) => void;
}) {
  const totals = entries.reduce(
    (sum, entry) => {
      const values = rowValues(entry);
      return {
        grossSales: sum.grossSales + values.grossSales,
        netSales: sum.netSales + values.netSales,
        grossReceipts: sum.grossReceipts + values.grossReceipts,
        serviceCharge: sum.serviceCharge + values.serviceCharge,
        tip: sum.tip + values.tip,
        cash: sum.cash + values.cash,
        card: sum.card + values.card,
        grab: sum.grab + values.grab,
        collections: sum.collections + values.collections,
        discounts: sum.discounts + values.discounts,
        vatSales: sum.vatSales + values.vatSales,
        vatCollected: sum.vatCollected + values.vatCollected,
        vatExempt: sum.vatExempt + values.vatExempt,
      };
    },
    { grossSales: 0, netSales: 0, grossReceipts: 0, serviceCharge: 0, tip: 0, cash: 0, card: 0, grab: 0, collections: 0, discounts: 0, vatSales: 0, vatCollected: 0, vatExempt: 0 },
  );
  return (
    <section className="flex min-h-0 max-h-[calc(100dvh-13rem)] flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:max-h-[697px]">
      <div className="shrink-0 border-b border-slate-200 px-4 py-4 sm:px-5">
        <h2 className="text-lg font-semibold text-slate-900">Sales Entries</h2>
        <p className="mt-1 text-sm text-slate-700">{entries.length} records for the selected branch</p>
      </div>
      {loading && <p className="px-4 py-3 text-sm text-slate-700" role="status">Loading sales entries...</p>}
      {!loading && !entries.length && <p className="px-4 py-6 text-sm text-slate-700">No sales entries found for this branch and selected filters.</p>}
      {entries.length > 0 && (
        <ScrollableListTable
          ariaLabel="Sales entries"
          className="min-h-0 flex-1 overflow-x-hidden"
          contentClassName="flex min-h-0 flex-1 flex-col"
          rowsClassName="min-h-0 flex-1"
          header={
            <div role="row" className={`${listGrid} bg-slate-100 text-xs font-semibold`}>
              <div role="columnheader" className={`${cell} text-left ${columnColor.date}`}>Date</div>
              <div role="columnheader" className={`${cell} ${compactHidden} text-right font-bold ${columnColor.sales}`}>Gross Sales</div>
              <div role="columnheader" className={`${cell} ${mdHiddenBelowXl} text-right font-semibold ${columnColor.collections}`}>Collections</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right font-semibold ${columnColor.cash}`}>Cash</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right ${columnColor.card}`}>Card</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right ${columnColor.grab}`}>Grab</div>
              <div role="columnheader" className={`${cell} ${mobileHidden} text-right ${columnColor.discounts}`}>Discounts</div>
              <div role="columnheader" className={`${cell} ${compactHidden} text-right ${columnColor.vat}`}>VAT Sales</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right ${columnColor.vat}`}>VAT Collected</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right ${columnColor.vat}`}>VAT Exempt</div>
              <div role="columnheader" className={`${cell} text-right font-bold ${columnColor.sales}`}>Net Sales</div>
              <div role="columnheader" className={`${cell} ${grossReceiptsVisibility} text-right font-bold ${columnColor.receipts}`}>Gross Receipts</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right font-bold ${columnColor.serviceCharge}`}>Service Charge</div>
              <div role="columnheader" className={`${cell} ${wideOnly} text-right font-bold ${columnColor.tip}`}>Tip</div>
            </div>
          }
          footer={
            <div role="row" aria-label="Sales entry totals" className={`${listGrid} border-t-2 border-slate-300 bg-slate-100 text-sm font-bold`}>
              <div role="cell" className={`${footerCell} text-left ${columnColor.date}`}>Total</div>
              <div role="cell" className={`${footerCell} ${compactHidden} text-right tabular-nums ${columnColor.sales}`}>{formatCents(totals.grossSales)}</div>
              <div role="cell" className={`${footerCell} ${mdHiddenBelowXl} text-right tabular-nums ${columnColor.collections}`}>{formatCents(totals.collections)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.cash}`}>{formatCents(totals.cash)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.card}`}>{formatCents(totals.card)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.grab}`}>{formatCents(totals.grab)}</div>
              <div role="cell" className={`${footerCell} ${mobileHidden} text-right tabular-nums ${columnColor.discounts}`}>{formatCents(totals.discounts)}</div>
              <div role="cell" className={`${footerCell} ${compactHidden} text-right tabular-nums ${columnColor.vat}`}>{formatCents(totals.vatSales)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.vat}`}>{formatCents(totals.vatCollected)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.vat}`}>{formatCents(totals.vatExempt)}</div>
              <div role="cell" className={`${footerCell} text-right tabular-nums ${columnColor.sales}`}>{formatCents(totals.netSales)}</div>
              <div role="cell" className={`${footerCell} ${grossReceiptsVisibility} text-right tabular-nums ${columnColor.receipts}`}>{formatCents(totals.grossReceipts)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.serviceCharge}`}>{formatCents(totals.serviceCharge)}</div>
              <div role="cell" className={`${footerCell} ${wideOnly} text-right tabular-nums ${columnColor.tip}`}>{formatCents(totals.tip)}</div>
            </div>
          }
        >
          {entries.map((entry) => {
            const values = rowValues(entry);
            return (
              <div
                key={entry.id}
                role="row"
                tabIndex={0}
                aria-label={`Open sales entry ${formatDate(entry.date)}`}
                onClick={() => onEdit(entry)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onEdit(entry);
                  }
                }}
                className={`${listGrid} cursor-pointer border-b border-slate-100 text-sm text-slate-900 last:border-b-0 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700`}
              >
                {/* Tints are dropped in dark mode (`dark:bg-transparent`) so the row's
                    even-band (`--night-row-stripe`) shows through evenly across the
                    whole row; light mode keeps the per-column tints. */}
                <div role="cell" className={`${cell} whitespace-nowrap text-left ${columnColor.date} ${columnBg.date} dark:bg-transparent`}>{formatDate(entry.date)}</div>
                <div role="cell" className={`${cell} ${compactHidden} text-right font-bold tabular-nums ${columnColor.sales} ${columnBg.sales} dark:bg-transparent`}>{formatCents(values.grossSales)}</div>
                <div role="cell" className={`${cell} ${mdHiddenBelowXl} text-right font-semibold tabular-nums ${columnColor.collections} ${columnBg.collections} dark:bg-transparent`}>{formatCents(values.collections)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right font-semibold tabular-nums ${columnColor.cash} ${columnBg.cash} dark:bg-transparent`}>{formatCents(values.cash)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right tabular-nums ${columnColor.card} ${columnBg.card} dark:bg-transparent`}>{formatCents(values.card)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right tabular-nums ${columnColor.grab} ${columnBg.grab} dark:bg-transparent`}>{formatCents(values.grab)}</div>
                <div role="cell" className={`${cell} ${mobileHidden} text-right tabular-nums ${columnColor.discounts} ${columnBg.discounts} dark:bg-transparent`}>{formatCents(values.discounts)}</div>
                <div role="cell" className={`${cell} ${compactHidden} text-right tabular-nums ${columnColor.vat} ${columnBg.vat} dark:bg-transparent`}>{formatCents(values.vatSales)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right tabular-nums ${columnColor.vat} ${columnBg.vat} dark:bg-transparent`}>{formatCents(values.vatCollected)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right tabular-nums ${columnColor.vat} ${columnBg.vat} dark:bg-transparent`}>{formatCents(values.vatExempt)}</div>
                <div role="cell" className={`${cell} text-right font-bold tabular-nums ${columnColor.sales} ${columnBg.sales} dark:bg-transparent`}>{formatCents(values.netSales)}</div>
                <div role="cell" className={`${cell} ${grossReceiptsVisibility} text-right font-bold tabular-nums ${columnColor.receipts} ${columnBg.receipts} dark:bg-transparent`}>{formatCents(values.grossReceipts)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right font-bold tabular-nums ${columnColor.serviceCharge} ${columnBg.serviceCharge} dark:bg-transparent`}>{formatCents(values.serviceCharge)}</div>
                <div role="cell" className={`${cell} ${wideOnly} text-right font-bold tabular-nums ${columnColor.tip} ${columnBg.tip} dark:bg-transparent`}>{formatCents(values.tip)}</div>
              </div>
            );
          })}
        </ScrollableListTable>
      )}
    </section>
  );
}
