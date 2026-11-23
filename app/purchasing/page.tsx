import Link from "next/link";
import PurchasingPageHeader from "@/components/purchasing/PurchasingPageHeader";

export default function PurchasingPage() {
  return (
    <main className="min-h-0 w-full bg-slate-50 p-4 sm:p-6">
      <div className="w-full">
        <PurchasingPageHeader
          title="Purchasing"
          subtitle="Monitor inventory, organize products, and dispatch deliveries."
        />
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/purchasing/delivery", title: "Delivery", subtitle: "Dispatch Stockroom and Commissary items to branches.", accent: "border-emerald-200 bg-emerald-50 text-emerald-800" },
            { href: "/purchasing/stockroom", title: "Stockroom", subtitle: "Stockroom inventory and products.", accent: "border-blue-200 bg-blue-50 text-blue-800" },
            { href: "/purchasing/commissary", title: "Commissary", subtitle: "Commissary inventory and products.", accent: "border-amber-200 bg-amber-50 text-amber-800" },
            { href: "/purchasing/catalog", title: "Categories", subtitle: "Organize Stockroom and Commissary categories and sub-categories.", accent: "border-violet-200 bg-violet-50 text-violet-800" },
          ].map((item) => (
            <Link key={item.href} href={item.href} className={`min-h-40 rounded-xl border p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${item.accent}`}>
              <h2 className="text-xl font-bold">{item.title}</h2>
              <p className="mt-2 max-w-md text-sm opacity-80">{item.subtitle}</p>
              <span className="mt-6 inline-flex rounded-lg bg-white/70 px-3 py-2 text-sm font-semibold">Open {item.title}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
