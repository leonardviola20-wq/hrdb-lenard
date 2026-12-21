/**
 * Purge every saved SSS report draft from the central database.
 *
 * Dry run by default — prints what it would delete and exits.
 * Usage:
 *   npx tsx scripts/purge-sss-report-drafts.ts            # dry run (counts only)
 *   npx tsx scripts/purge-sss-report-drafts.ts --confirm  # actually delete
 */
import { getSssContributionsPrisma } from "../lib/sssReportPrisma";

async function main() {
  const confirm = process.argv.includes("--confirm");
  const client = getSssContributionsPrisma();

  const rows = await client.sssReportDraft.groupBy({
    by: ["kind", "employerId"],
    _count: { _all: true },
  });
  const total = await client.sssReportDraft.count();

  console.log(`Saved SSS report drafts: ${total} draft${total === 1 ? "" : "s"}`);
  for (const row of rows) {
    console.log(`  · ${row.kind} · employer ${row.employerId ?? "(none)"}: ${row._count._all}`);
  }

  if (total === 0) {
    console.log("No saved SSS report drafts found. Nothing to do.");
    return;
  }
  if (!confirm) {
    console.log(`Dry run: ${total} draft${total === 1 ? "" : "s"} would be deleted. Re-run with --confirm to delete them.`);
    return;
  }

  const removed = (await client.sssReportDraft.deleteMany({})).count;
  console.log(`Deleted ${removed} saved SSS report draft${removed === 1 ? "" : "s"}.`);
}

main()
  .catch((error) => {
    console.error("Purge SSS report drafts failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getSssContributionsPrisma().$disconnect().catch(() => undefined);
  });
