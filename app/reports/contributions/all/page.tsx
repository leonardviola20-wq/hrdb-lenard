import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsContributionsAllRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/contributions/all", searchParams);
  return null;
}
