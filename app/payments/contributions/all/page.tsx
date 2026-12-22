import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

type SearchParams = Promise<{
  provider?: string | string[];
  employerId?: string | string[];
  from?: string | string[];
  draftId?: string | string[];
}>;

/**
 * Legacy `/payments/contributions/all` → `/payments/sss/new` for SSS (the only provider
 * that still uses this editor). Non-SSS providers fall back to the Payments dashboard.
 */
export default async function LegacyAllContributionReportsRedirect({ searchParams }: { searchParams: SearchParams }) {
  const { provider, employerId, from, draftId } = await searchParams;
  const providerValue = typeof provider === "string" ? provider : "sss";
  const employer = typeof employerId === "string" ? employerId : undefined;
  if (providerValue !== "sss") redirect(withQuery("/payments", { employerId: employer }));
  redirect(withQuery("/payments/sss/new", {
    employerId: employer,
    from: typeof from === "string" ? from : undefined,
    draftId: typeof draftId === "string" ? draftId : undefined,
  }));
}
