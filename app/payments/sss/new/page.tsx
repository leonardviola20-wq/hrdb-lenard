import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import ContributionProviderContent from "@/components/payments/sss/contributions/Content";
import { PAYMENTS_HOME_HREF } from "@/lib/payments";

type SearchParams = Promise<{
  employerId?: string | string[];
}>;

/**
 * SSS Contribution "New" editor + all-reports list for the employer in `?employerId=`.
 * Replaces `/payments/contributions/all?provider=sss` (kept as a redirect).
 */
export default async function SssNewContributionPage({ searchParams }: { searchParams: SearchParams }) {
  const { employerId } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" && /^\d+$/.test(employerId) && Number(employerId) > 0
    ? employerId
    : undefined;

  return (
    <main className="min-h-0 w-full flex-1 bg-gray-50 p-4 sm:p-6">
      <div className="w-full">
        {selectedEmployerId ? (
          <ContributionProviderContent
            key={`sss:${employerId}`}
            provider="sss"
            initialEmployerId={selectedEmployerId}
            allReportsMode
          />
        ) : (
          <div>
            <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
              <Link href={PAYMENTS_HOME_HREF} className="rounded text-blue-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                Payments
              </Link>
              <ChevronRightIcon aria-hidden="true" className="h-3 w-3" />
              <span aria-current="page" className="text-slate-900">SSS</span>
            </nav>
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Select an employer on the Payments dashboard to view SSS contribution reports.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
