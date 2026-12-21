import { formatGrabSaleMoney } from "@/lib/grab-sales";

type GrabSalesEntrySalesCardProps = {
  fieldClass: string;
  numberOfOrders: string;
  orderValue: string;
  merchantPromo: string;
  adjustments: string;
  onNumberOfOrdersChange: (value: string) => void;
  onOrderValueChange: (value: string) => void;
  onMerchantPromoChange: (value: string) => void;
  onAdjustmentsChange: (value: string) => void;
  netSales: number;
  commission: number;
  earnings: number;
  totalEarnings: number;
};

type MoneySummaryProps = {
  label: string;
  formula: string;
  value: number;
  emphasized?: boolean;
};

function MoneySummary({ label, formula, value, emphasized = false }: MoneySummaryProps) {
  return (
    <dl className={`rounded-lg border p-3 ${emphasized ? "border-blue-200 bg-blue-50" : "border-slate-200 bg-white"}`}>
      <dt className="text-sm font-medium text-slate-700">{label}</dt>
      <dd className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{formatGrabSaleMoney(value)}</dd>
      <dd className="mt-1 text-xs text-slate-700">{formula}</dd>
    </dl>
  );
}

export function GrabSalesEntrySalesCard({
  fieldClass,
  numberOfOrders,
  orderValue,
  merchantPromo,
  adjustments,
  onNumberOfOrdersChange,
  onOrderValueChange,
  onMerchantPromoChange,
  onAdjustmentsChange,
  netSales,
  commission,
  earnings,
  totalEarnings,
}: GrabSalesEntrySalesCardProps) {
  return (
    <section
      aria-labelledby="grab-sale-sales-heading"
      className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
    >
      <h3 id="grab-sale-sales-heading" className="mb-3 text-base font-semibold text-slate-900">Sales</h3>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <label htmlFor="grab-sale-orders" className="mb-1.5 block text-sm font-medium text-slate-700"># Orders</label>
          <input
            id="grab-sale-orders"
            type="number"
            min="0"
            step="1"
            required
            value={numberOfOrders}
            onChange={(event) => onNumberOfOrdersChange(event.target.value)}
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
            onChange={(event) => onOrderValueChange(event.target.value)}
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
            onChange={(event) => onMerchantPromoChange(event.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="grab-sale-adjustments" className="mb-1.5 block text-sm font-medium text-slate-700">Adjustments</label>
          <input
            id="grab-sale-adjustments"
            type="number"
            step="0.01"
            value={adjustments}
            onChange={(event) => onAdjustmentsChange(event.target.value)}
            className={fieldClass}
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-700">Net Sales</p>
          <p className="mt-0.5 text-xs text-slate-600">Order Value less Merchant Promo</p>
        </div>
        <p className="text-base font-bold tabular-nums text-slate-900">{formatGrabSaleMoney(netSales)}</p>
      </div>

      <h3 className="mt-4 mb-2 text-sm font-semibold text-slate-900">Commission and Earnings</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <MoneySummary label="Commission 15%" formula="Net Sales * 15%" value={commission} />
        <MoneySummary label="Earnings" formula="Net Sales less Commission" value={earnings} />
      </div>

      <div className="mt-3">
        <MoneySummary
          label="Total Earnings"
          formula="Earnings plus Adjustments"
          value={totalEarnings}
          emphasized
        />
      </div>
    </section>
  );
}
