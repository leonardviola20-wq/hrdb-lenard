import { redirect } from "next/navigation";

/** Legacy `/payments/contributions/sss` → Payments dashboard. */
export default function SssContributionsPage() {
  redirect("/payments");
}
