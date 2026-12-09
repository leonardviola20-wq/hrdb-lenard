import { redirect } from "next/navigation";

export default function PagibigContributionsPage() {
  redirect("/payments/contributions?provider=pagibig");
}
