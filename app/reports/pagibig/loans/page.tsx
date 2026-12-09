import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsPagibigLoansRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/pagibig/loans", searchParams);
  return null;
}
