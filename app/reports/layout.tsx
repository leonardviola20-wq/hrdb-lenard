"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { clearSssContributionCreateIntent } from "@/components/contribution-provider/sssContributionCreateIntent";

export default function ReportsLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/reports/contributions/all") clearSssContributionCreateIntent();
  }, [pathname]);

  return children;
}
