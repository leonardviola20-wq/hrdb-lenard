# Iteration 2

- [x] Add STOCKROOM/COMMISSARY inventory-area scope to purchasing Prisma models and migration.
- [x] Scope purchasing inventory/category/product API queries and mutations by inventory area.
- [x] Scope delivery items by source inventory area and validate mixed-area deliveries.
- [x] Convert `/purchasing` into a full-width three-button launcher.
- [x] Move the inventory workspace to `/purchasing/stockroom` using full-width layout.
- [x] Add `/purchasing/commissary` with shared area-scoped inventory behavior.
- [x] Add `/purchasing/delivery` with a dedicated full-width delivery workspace.
- [x] Remove nested max-width constraints from all purchasing pages.
- [x] Update `TECHNICAL.md` and purchasing tests.
- [x] Verify purchasing routes, lint, TypeScript, build, and migration status.

# Iteration 3

- [x] Remove the Back button from `/purchasing` launcher only.
- [x] Add catalog-only product support with nullable UoM and no stock row.
- [x] Add validated Commissary catalog import and categorized 217-item workbook data.
- [x] Preserve original names, detect duplicates, and surface ambiguous names in the import report.
- [x] Update global readable text color tokens/defaults and audit low-contrast explicit classes.
- [x] Preserve semantic status, alert, chart, placeholder, and inverse text colors.
- [x] Update `.clinerules`, `TECHNICAL.md`, and project memory.
- [x] Add focused catalog data tests and verify global contrast token ratios.
- [x] Verify TypeScript, focused lint/tests, migration status, launcher/back behavior, and catalog preview.
- [ ] Regenerate Prisma client after stopping the active Next.js dev server; then verify the inventory API and production build.
