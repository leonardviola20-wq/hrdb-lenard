import { redirectToPayments, type LegacySearchParams } from "../_redirect";

export default async function ReportsPhilhealthRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/philhealth", searchParams);
  return null;
}
