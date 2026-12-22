import { redirect } from "next/navigation";

/** Legacy `/payments/contributions/pagibig` → Payments dashboard. */
export default function PagibigContributionsPage() {
  redirect("/payments");
}
