import { DeliveryWorkspace } from "@/components/purchasing/DeliveryWorkspace";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";

export default function DeliveryPage() {
  return (
    <main className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader title="Delivery" subtitle="Dispatch Stockroom and Commissary items to company branches." showBreadcrumb />
        <DeliveryWorkspace />
      </div>
    </main>
  );
}
