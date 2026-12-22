import { redirect } from "next/navigation";

/** Legacy `/payments/contributions/philhealth` → Payments dashboard. */
export default function PhilhealthContributionsPage() {
  redirect("/payments");
}
