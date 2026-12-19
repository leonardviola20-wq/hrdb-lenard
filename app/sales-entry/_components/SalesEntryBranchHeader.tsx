import type { SalesEntryBranch } from "@/lib/salesEntry";

export function SalesEntryBranchHeader({
  branch,
  headingLevel,
  hideAddressOnMobile = false,
}: {
  branch: SalesEntryBranch;
  headingLevel: "h1" | "h2" | "h3";
  hideAddressOnMobile?: boolean;
}) {
  const Heading = headingLevel;

  return (
    <header className="mb-2 border-b border-slate-300 pb-4">
      <div className="flex items-start gap-4">
        {branch.logo ? (
          <img
            src={branch.logo}
            alt={`${branch.name} logo`}
            className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
          />
        ) : (
          <div
            aria-label={`${branch.name} logo unavailable`}
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            No logo
          </div>
        )}
        <div className="min-w-0">
          <Heading className="break-words text-xl font-bold text-slate-900">{branch.name}</Heading>
          <p className={`${hideAddressOnMobile ? "hidden sm:block " : ""}mt-1 break-words text-sm text-slate-700`}>
            {branch.address || "Address not set"}
          </p>
          <p className="mt-1 break-words text-sm text-slate-700">
            {branch.contactNumber || "Contact number not set"}
          </p>
        </div>
      </div>
    </header>
  );
}
