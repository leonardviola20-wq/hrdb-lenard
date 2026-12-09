import { redirect } from "next/navigation";
import { legacyReportsRedirectTarget } from "@/lib/payments";

export type LegacySearchParams = Promise<Record<string, string | string[] | undefined>>;

function toSearch(params: Record<string, string | string[] | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") search.set(key, value);
    else if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    }
  }
  return search.toString();
}

/** Forwards a legacy `/reports/*` URL to the matching Payments module route. */
export async function redirectToPayments(pathname: string, searchParams: LegacySearchParams): Promise<never> {
  const target = legacyReportsRedirectTarget(pathname, toSearch(await searchParams)) ?? "/payments";
  redirect(target);
}
