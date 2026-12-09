"use client";

import { useState } from "react";
import EmployerProviderLauncher from "@/components/contribution-provider/EmployerProviderLauncher";
import ContributionPaymentSummary from "./ContributionPaymentSummary";
import type { ContributionProvider } from "./types";

const providers = [
  { label: "SSS", href: "/payments/contributions", provider: "sss" },
  { label: "PagIBIG", href: "/payments/contributions", provider: "pagibig" },
  { label: "PhilHealth", href: "/payments/contributions", provider: "philhealth" },
];

export default function ContributionLanding({
  initialEmployerId,
  initialProvider,
}: {
  initialEmployerId?: string;
  initialProvider: ContributionProvider;
}) {
  const [employerId, setEmployerId] = useState(initialEmployerId);

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <EmployerProviderLauncher
        initialEmployerId={employerId}
        initialProvider={initialProvider}
        vertical
        responsiveProviderLayout
        stickyOnDesktop
        showProviderActions
        onEmployerChange={setEmployerId}
        providers={providers}
      />
      <ContributionPaymentSummary employerId={employerId} provider={initialProvider} />
    </div>
  );
}
