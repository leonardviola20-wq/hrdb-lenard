import Link from "next/link";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";
import { PurchasingWorkspace } from "@/components/purchasing/PurchasingWorkspace";
import type { PurchasingInventoryArea } from "@/lib/purchasingDelivery";

const inventoryAreas: Array<{ value: PurchasingInventoryArea; label: string }> = [
  { value: "STOCKROOM", label: "Stockroom" },
  { value: "COMMISSARY", label: "Commissary" },
];

export function PurchasingStocksPage({ inventoryArea }: { inventoryArea: PurchasingInventoryArea }) {
  const activeTabId = `stocks-tab-${inventoryArea.toLowerCase()}`;

  return (
    <main className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader
          title="Stocks"
          subtitle="Monitor Stockroom and Commissary inventory and manage products."
          showBreadcrumb
        />
        <nav role="tablist" aria-label="Inventory area" className="mt-0 flex border-b border-slate-200">
          {inventoryAreas.map((area) => {
            const tabId = `stocks-tab-${area.value.toLowerCase()}`;
            const isSelected = inventoryArea === area.value;

            return (
              <Link
                key={area.value}
                id={tabId}
                role="tab"
                aria-selected={isSelected}
                aria-controls="stocks-panel"
                href={`/purchasing/stocks?area=${area.value}`}
                className={`border-b-2 px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  isSelected
                    ? "border-blue-700 text-blue-800"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {area.label}
              </Link>
            );
          })}
        </nav>
        <div
          id="stocks-panel"
          role="tabpanel"
          aria-labelledby={activeTabId}
        >
          <PurchasingWorkspace key={inventoryArea} inventoryArea={inventoryArea} hideDeliveryWorkspace />
        </div>
      </div>
    </main>
  );
}
