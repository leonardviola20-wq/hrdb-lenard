import { redirectToPayments, type LegacySearchParams } from "../_redirect";

export default async function ReportsContributionsRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/contributions", searchParams);
  return null;
}
