import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

/** Legacy `/payments/loans/new` → `/payments/sss/loans/new` (keeps the query string). */
export default async function LegacySssLoanNewRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const entries = Object.entries(await searchParams).flatMap(([key, value]) =>
    typeof value === "string" ? [[key, value] as [string, string]] : [],
  );
  redirect(withQuery("/payments/sss/loans/new", Object.fromEntries(entries)));
}
