import Link from "next/link";

type PurchasingPageHeaderProps = {
  title: string;
  subtitle: string;
  showBreadcrumb?: boolean;
};

export default function PurchasingPageHeader({
  title,
  subtitle,
  showBreadcrumb = false,
}: PurchasingPageHeaderProps) {
  return (
    <div className="mb-5">
      {showBreadcrumb && (
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-sm text-slate-600">
          <Link
            href="/purchasing"
            className="font-medium text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Purchasing
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-slate-900">{title}</span>
        </nav>
      )}
      <header className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </header>
    </div>
  );
}
