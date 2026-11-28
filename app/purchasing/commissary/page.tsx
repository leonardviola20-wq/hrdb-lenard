import { PurchasingWorkspace } from "@/components/purchasing/PurchasingWorkspace";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";

export default function CommissaryPage() {
  return (
    <main className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader title="Commissary" subtitle="Monitor Commissary inventory and manage products." showBreadcrumb />
        <PurchasingWorkspace inventoryArea="COMMISSARY" hideDeliveryWorkspace />
      </div>
    </main>
  );
}
