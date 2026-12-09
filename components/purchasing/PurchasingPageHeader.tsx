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
    <div>
      {showBreadcrumb && (
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-sm text-slate-700">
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
      <header className="page-header-surface mb-4 border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-700">{subtitle}</p>
      </header>
    </div>
  );
}
