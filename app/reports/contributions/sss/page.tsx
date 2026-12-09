import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsContributionsSssRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/contributions/sss", searchParams);
  return null;
}
