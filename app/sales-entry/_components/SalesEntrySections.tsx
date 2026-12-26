import { calculateSalesEntry, type SalesEntryInput, type SalesEntryRefundItem } from "@/lib/salesEntry";
import type { SalesEntryCardPayment } from "@/lib/salesEntry";
import type { SalesEntryCardType, SalesEntryCreateCardTypeResult } from "../_hooks/useSalesEntryData";
import { SalesEntryCardPayments } from "./SalesEntryCardPayments";
import { SalesEntryRefunds } from "./SalesEntryRefunds";
import {
  SalesEntryColumnCountField,
  SalesEntryColumnMoneyField,
  SalesEntryColumnReadOnlyValue,
  salesEntryCardClass,
  salesEntryColumnLabelClass,
  salesEntryColumnRowClass,
  salesEntryPlainNumberFormatter,
  SalesEntrySection,
} from "./SalesEntryFields";

type MoneyField = Exclude<keyof SalesEntryInput, "date" | "employerId" | "branch" | "cardPayments" | "refundItems" | "pax" | "tableCount">;
type MoneyChange = (field: MoneyField, amount: number) => void;
const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function SalesEntrySalesSection({
  value,
  onMoneyChange,
}: {
  value: SalesEntryInput;
  onMoneyChange: MoneyChange;
}) {
  const amounts = calculateSalesEntry(value);
  return (
    <SalesEntrySection title="Gross Sales">
      <div className={salesEntryCardClass}>
        <div className="space-y-2">
          <div className={salesEntryColumnRowClass}>
            <SalesEntryColumnMoneyField id="sales-entry-gross-sales" label="Gross Sales" value={value.grossSales} onChange={(amount) => onMoneyChange("grossSales", amount)} className="md:col-span-3" />
          </div>
          <div className={salesEntryColumnRowClass}>
            <SalesEntryColumnMoneyField id="sales-entry-service-charge" label="Service Charge" value={value.serviceCharge} onChange={(amount) => onMoneyChange("serviceCharge", amount)} />
            <SalesEntryColumnMoneyField id="sales-entry-delivery-charge" label="Delivery Charge" value={value.deliveryCharge} onChange={(amount) => onMoneyChange("deliveryCharge", amount)} />
          </div>
          <div className={salesEntryColumnRowClass}>
            <SalesEntryColumnMoneyField id="sales-entry-less-vat" label="Less VAT" value={value.lessVat} onChange={(amount) => onMoneyChange("lessVat", amount)} />
            <SalesEntryColumnMoneyField id="sales-entry-local-tax" label="Plus Local Tax" value={value.localTax} onChange={(amount) => onMoneyChange("localTax", amount)} />
          </div>
          <div className={salesEntryColumnRowClass}>
            <SalesEntryColumnMoneyField id="sales-entry-gross-refund" label="Less Gross Refund" value={value.grossRefund} onChange={(amount) => onMoneyChange("grossRefund", amount)} />
            <SalesEntryColumnReadOnlyValue label="Less Discount" value={currency.format(amounts.discounts)} emphasized={false} />
          </div>
          <div className={salesEntryColumnRowClass}>
            <SalesEntryColumnReadOnlyValue label="Gross Receipts" value={currency.format(amounts.grossReceipts)} valueClassName="md:col-span-3" />
          </div>
        </div>
      </div>
    </SalesEntrySection>
  );
}

export function SalesEntryCollectionsSection({
  value,
  onMoneyChange,
  cardTypes,
  cardPayments,
  onCardPaymentsChange,
  onCreateCardType,
}: {
  value: SalesEntryInput;
  onMoneyChange: MoneyChange;
  cardTypes: SalesEntryCardType[];
  cardPayments: SalesEntryCardPayment[];
  onCardPaymentsChange: (payments: SalesEntryCardPayment[]) => void;
  onCreateCardType: (name: string) => Promise<SalesEntryCreateCardTypeResult>;
}) {
  const amounts = calculateSalesEntry(value);
  return (
    <SalesEntrySection title="Collections">
      <div className={salesEntryCardClass}>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-cash" label="Cash Tender" value={value.cashTender} onChange={(amount) => onMoneyChange("cashTender", amount)} />
          <SalesEntryColumnMoneyField id="sales-entry-grab-sales" label="Grab Sales" value={value.grabSales} onChange={(amount) => onMoneyChange("grabSales", amount)} />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryCardPayments
            cardTypes={cardTypes}
            payments={cardPayments}
            onChange={onCardPaymentsChange}
            total={currency.format(amounts.cards)}
            onCreateCardType={onCreateCardType}
          />
          <SalesEntryColumnMoneyField id="sales-entry-gcash" label="GCash Payment" value={value.gcashPayment} onChange={(amount) => onMoneyChange("gcashPayment", amount)} />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnReadOnlyValue
            label="Total Collection"
            value={currency.format(amounts.totalCollection)}
            labelClassName="md:col-start-3"
          />
        </div>
      </div>
    </SalesEntrySection>
  );
}

export function SalesEntryDiscountsSection({
  value,
  onMoneyChange,
  onRefundItemsChange,
}: {
  value: SalesEntryInput;
  onMoneyChange: MoneyChange;
  onRefundItemsChange: (refundItems: SalesEntryRefundItem[]) => void;
}) {
  const amounts = calculateSalesEntry(value);
  return (
    <SalesEntrySection title="Discounts & Refund">
      <div className={salesEntryCardClass}>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-senior" label="Senior" value={value.seniorDiscount} onChange={(amount) => onMoneyChange("seniorDiscount", amount)} />
          <SalesEntryColumnMoneyField id="sales-entry-promo" label="Promo" value={value.promoDiscount} onChange={(amount) => onMoneyChange("promoDiscount", amount)} />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-pwd" label="PWD" value={value.pwdDiscount} onChange={(amount) => onMoneyChange("pwdDiscount", amount)} />
          <SalesEntryRefunds
            refunds={value.refundItems ?? []}
            onChange={onRefundItemsChange}
            total={currency.format(amounts.refunds)}
          />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnReadOnlyValue label="Total Discounts" value={currency.format(amounts.discounts)} labelClassName="md:col-start-3" />
        </div>
      </div>
    </SalesEntrySection>
  );
}

export function SalesEntryTotalsSection({
  value,
  onMoneyChange,
  onCountChange,
}: {
  value: SalesEntryInput;
  onMoneyChange: MoneyChange;
  onCountChange: (field: "pax" | "tableCount", count: number) => void;
}) {
  const amounts = calculateSalesEntry(value);
  return (
    <SalesEntrySection title="Totals">
      <div className={salesEntryCardClass} data-tab-column-order="true">
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-vat-sales" label="VAT Sales" value={value.vatSales} onChange={(amount) => onMoneyChange("vatSales", amount)} />
          <SalesEntryColumnCountField id="sales-entry-pax" label="Total Number of Pax" value={value.pax} onChange={(count) => onCountChange("pax", count)} />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-vat-collected" label="VAT Collected" value={value.vatCollected} onChange={(amount) => onMoneyChange("vatCollected", amount)} />
          <SalesEntryColumnCountField id="sales-entry-tables" label="Table Count" value={value.tableCount} onChange={(count) => onCountChange("tableCount", count)} />
        </div>
        <div className={salesEntryColumnRowClass}>
          <SalesEntryColumnMoneyField id="sales-entry-vat-exempt" label="VAT Exempt" value={value.vatExempt} onChange={(amount) => onMoneyChange("vatExempt", amount)} />
          <span className={salesEntryColumnLabelClass}>Average Sales per Pax</span>
          <span className="min-w-0 break-words text-right text-sm tabular-nums text-slate-900">{salesEntryPlainNumberFormatter.format(amounts.averageSalesPerPax)}</span>
        </div>
      </div>
    </SalesEntrySection>
  );
}
