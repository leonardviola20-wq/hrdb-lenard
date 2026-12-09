import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import ContributionProviderContent from "@/components/sss/contributions/Content";
import { PAYMENTS_HOME_HREF } from "@/lib/payments";
import type { ContributionProvider } from "@/components/contribution-provider/types";

type SearchParams = Promise<{
  provider?: string | string[];
  employerId?: string | string[];
}>;

function isProvider(value: string | string[] | undefined): value is ContributionProvider {
  return value === "sss" || value === "pagibig" || value === "philhealth";
}

export default async function AllContributionReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const { provider, employerId } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" && /^\d+$/.test(employerId) && Number(employerId) > 0
    ? employerId
    : undefined;
  const selectedProvider = isProvider(provider) ? provider : null;

  return (
    <main className="min-h-0 w-full flex-1 bg-gray-50 p-4 sm:p-6">
      <div className="w-full">
        {selectedProvider && selectedEmployerId ? (
          <ContributionProviderContent
            key={`${selectedProvider}:${employerId}`}
            provider={selectedProvider}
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
              <span aria-current="page" className="text-slate-900">Contribution</span>
            </nav>
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Select a valid provider and employer from the Contribution Page to view reports.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
