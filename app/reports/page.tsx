import { redirectToPayments, type LegacySearchParams } from "./_redirect";

export default async function ReportsRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports", searchParams);
  return null;
}
