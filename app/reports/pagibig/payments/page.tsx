import { redirectToPayments, type LegacySearchParams } from "../../_redirect";

export default async function ReportsPagibigPaymentsRedirectPage({ searchParams }: { searchParams: LegacySearchParams }) {
  await redirectToPayments("/reports/pagibig/payments", searchParams);
  return null;
}
