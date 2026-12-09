import { redirectToPayments, type LegacySearchParams } from "../_redirect";

export default async function ReportsSssRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/sss", searchParams);
  return null;
}
