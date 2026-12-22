"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { clearSssContributionCreateIntent } from "@/components/payments/sss/contributions/sssContributionCreateIntent";

export default function PaymentsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/payments/sss/new" && pathname !== "/payments/contributions/all") clearSssContributionCreateIntent();
  }, [pathname]);

  return children;
}
