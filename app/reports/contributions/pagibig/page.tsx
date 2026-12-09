import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsContributionsPagibigRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/contributions/pagibig", searchParams);
  return null;
}
