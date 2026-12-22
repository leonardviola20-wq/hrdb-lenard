import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

type SearchParams = Promise<{ employerId?: string | string[] }>;

/**
 * Legacy `/payments/contributions` landing is retired — the Payments dashboard
 * (`/payments`, with `?employerId=` when provided) is the canonical entry.
 */
export default async function LegacyContributionPage({ searchParams }: { searchParams: SearchParams }) {
  const { employerId } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" && /^\d+$/.test(employerId) && Number(employerId) > 0
    ? employerId
    : undefined;
  redirect(withQuery("/payments", { employerId: selectedEmployerId }));
}
