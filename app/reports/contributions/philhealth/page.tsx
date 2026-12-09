import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsContributionsPhilhealthRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/contributions/philhealth", searchParams);
  return null;
}
