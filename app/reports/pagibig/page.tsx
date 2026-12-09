import { redirectToPayments, type LegacySearchParams } from "../_redirect";

export default async function ReportsPagibigRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/pagibig", searchParams);
  return null;
}
