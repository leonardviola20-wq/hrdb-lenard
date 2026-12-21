import { prisma } from "@/lib/prisma";

/**
 * SSS reports, loans and monitor reports now live in the single central database.
 * These helpers remain as thin aliases to the shared Prisma client so callers keep
 * their existing method names while the multi-database split is retired.
 */
export function getSssContributionsPrisma() {
  return prisma;
}

export function getSssLoanReportsPrisma() {
  return prisma;
}

export function getSssLoansPrisma() {
  return prisma;
}

export function getCentralSssLoansPrisma() {
  return prisma;
}

export async function findSssReportDatabase(id: number) {
  const report = await prisma.sssReport.findUnique({ where: { id }, select: { id: true } });
  return report ? prisma : null;
}

export async function findSssDraftDatabase(id: number) {
  const draft = await prisma.sssReportDraft.findUnique({ where: { id }, select: { id: true } });
  return draft ? prisma : null;
}

export async function findLoanMonitorReportDatabase(id: string) {
  const report = await prisma.loanMonitorReport.findUnique({ where: { id }, select: { id: true } });
  return report ? prisma : null;
}
