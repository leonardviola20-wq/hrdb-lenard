import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";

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
    <>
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
      <PageHeader title={title} subtitle={subtitle} />
    </>
  );
}
