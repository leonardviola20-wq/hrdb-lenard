import { redirect } from "next/navigation";

export default function PhilhealthContributionsPage() {
  redirect("/payments/contributions?provider=philhealth");
}
