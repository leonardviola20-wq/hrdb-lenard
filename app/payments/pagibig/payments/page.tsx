import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Legacy `/payments/pagibig/payments` → `/payments/pagibig?view=payments`.
 * Payments are served by the shared PagIbigReportsPage with the Payments view selected.
 */
export default async function LegacyPagibigPaymentsRedirect({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const entries = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => (typeof value === "string" ? [[key, value] as [string, string]] : [])),
  );
  redirect(withQuery("/payments/pagibig", { ...entries, view: "payments" }));
}
