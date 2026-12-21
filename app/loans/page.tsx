import { redirect } from "next/navigation";
import { paymentsEmployersHref } from "@/lib/payments";

export const dynamic = "force-dynamic";

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<{ employerId?: string | string[] }>;
}) {
  const { employerId } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" &&
    /^\d+$/.test(employerId) &&
    Number(employerId) > 0
    ? employerId
    : undefined;

  redirect(selectedEmployerId ? paymentsEmployersHref(selectedEmployerId) : "/payments");
}
