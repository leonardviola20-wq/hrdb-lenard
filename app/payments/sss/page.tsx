import { Suspense } from "react";
import SssPaymentsPage from "@/components/payments/sss/SssPaymentsPage";

export default function Page() {
  return (
    <Suspense fallback={<main className="payments-page flex h-[calc(100dvh-8.5rem)] min-h-[26rem] max-h-[calc(100dvh-8.5rem)] w-full min-w-0 flex-1 flex-col overflow-hidden p-4 sm:p-6" aria-busy="true" />}>
      <SssPaymentsPage />
    </Suspense>
  );
}
