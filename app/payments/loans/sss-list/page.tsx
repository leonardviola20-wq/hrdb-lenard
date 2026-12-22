import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

/** Legacy `/payments/loans/sss-list` → `/payments/sss/loans/list` (keeps the query string). */
export default async function LegacySssLoanListRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const entries = Object.entries(params).flatMap(([key, value]) =>
    typeof value === "string" ? [[key, value] as [string, string]] : [],
  );
  redirect(withQuery("/payments/sss/loans/list", Object.fromEntries(entries)));
}
