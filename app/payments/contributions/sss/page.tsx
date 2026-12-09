import { redirect } from "next/navigation";

export default function SssContributionsPage() {
  redirect("/payments/contributions?provider=sss");
}
