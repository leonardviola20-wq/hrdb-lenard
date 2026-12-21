import { prisma } from "@/lib/prisma";

/** Contribution analytics read from the single central database. */
export function getSssContributionAnalyticsPrisma() {
  return prisma;
}
