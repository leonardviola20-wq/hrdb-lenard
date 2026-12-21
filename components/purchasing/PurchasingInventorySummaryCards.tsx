type PurchasingInventorySummaryCardsProps = {
  categoryCount: number;
  productCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  stockFilter: string;
  onStockFilterChange: (filter: string) => void;
};

const buttonClass = "rounded-xl border bg-white p-4 text-left shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700";

export function PurchasingInventorySummaryCards({
  categoryCount,
  productCount,
  lowStockCount,
  outOfStockCount,
  stockFilter,
  onStockFilterChange,
}: PurchasingInventorySummaryCardsProps) {
  return (
    <div className="mb-5 hidden grid-cols-1 gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">Categories</p>
        <p className="mt-2 text-2xl font-bold text-violet-700">{categoryCount}</p>
      </div>
      <button
        type="button"
        aria-label={`Total Products: ${productCount}`}
        aria-pressed={stockFilter === ""}
        onClick={() => onStockFilterChange("")}
        className={`${buttonClass} ${stockFilter === "" ? "border-blue-700 ring-1 ring-blue-200" : "border-slate-200 hover:border-blue-300 hover:shadow-md"}`}
      >
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">Total Products</span>
        <span className="mt-2 block text-2xl font-bold text-blue-700">{productCount}</span>
      </button>
      <button
        type="button"
        aria-label={`Low Stock: ${lowStockCount}`}
        aria-pressed={stockFilter === "LOW_STOCK"}
        onClick={() => onStockFilterChange("LOW_STOCK")}
        className={`${buttonClass} ${stockFilter === "LOW_STOCK" ? "border-amber-600 ring-1 ring-amber-200" : "border-slate-200 hover:border-amber-300 hover:shadow-md"}`}
      >
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">Low Stock</span>
        <span className="mt-2 block text-2xl font-bold text-amber-700">{lowStockCount}</span>
      </button>
      <button
        type="button"
        aria-label={`Out of Stock: ${outOfStockCount}`}
        aria-pressed={stockFilter === "OUT_OF_STOCK"}
        onClick={() => onStockFilterChange("OUT_OF_STOCK")}
        className={`${buttonClass} ${stockFilter === "OUT_OF_STOCK" ? "border-rose-600 ring-1 ring-rose-200" : "border-slate-200 hover:border-rose-300 hover:shadow-md"}`}
      >
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-700">Out of Stock</span>
        <span className="mt-2 block text-2xl font-bold text-rose-700">{outOfStockCount}</span>
      </button>
    </div>
  );
}
