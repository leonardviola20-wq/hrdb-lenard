import { PurchasingCatalogWorkspace } from "@/components/purchasing/PurchasingCatalogWorkspace";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";

export default function PurchasingCatalogPage() {
  return (
    <main className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader
          title="Categories"
          subtitle="Organize categories and sub-categories by inventory area."
          showBreadcrumb
        />
        <PurchasingCatalogWorkspace />
      </div>
    </main>
  );
}
