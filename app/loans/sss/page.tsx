import { redirect } from "next/navigation";
import { withQuery } from "@/lib/payments";

export default async function SssLoansPage({
  searchParams,
}: {
  searchParams: Promise<{ employerId?: string | string[]; kind?: string | string[] }>;
}) {
  const { employerId, kind } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" &&
    /^\d+$/.test(employerId) &&
    Number(employerId) > 0
    ? employerId
    : undefined;
  const selectedKind = kind === "CONTRIBUTION" || kind === "LOAN" ? kind : undefined;

  redirect(withQuery("/payments/loans/sss-list", {
    employerId: selectedEmployerId,
    kind: selectedKind,
  }));
}
