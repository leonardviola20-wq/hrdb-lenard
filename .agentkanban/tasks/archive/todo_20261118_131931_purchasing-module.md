# Iteration 1

- [x] Add purchasing models, enums, constraints, and migration to Prisma.
- [x] Add `/purchasing` page access and sidebar navigation.
- [x] Add authenticated purchasing API routes for inventory, categories, sub-categories, products, stock, and deliveries.
- [x] Implement category and sub-category management UI.
- [x] Implement product creation UI with cascading category/sub-category and SKU guidance.
- [x] Implement inventory KPIs, search, filters, and responsive table.
- [x] Implement delivery creation and status transition UI with server-side stock validation.
- [x] Add focused purchasing helper tests.
- [x] Update `TECHNICAL.md` and verify lint/build/tests.

# Iteration 2

- [x] Add product editing and explicit catalog-only setup without changing stock quantities.
- [x] Add transactional area reassignment with destination category mapping, duplicate checks, and delivery-history preservation.
- [x] Add focused payload validation, area-scope, and duplicate-conflict tests; exercise the authenticated API and UI workflows.
- [x] Reorder the Purchasing launcher with Delivery first and update `TECHNICAL.md`.
- [x] Verify TypeScript, focused lint/tests, and Purchasing UI/API behavior.

# Iteration 3

- [x] Add a Catalog tile and full-width Catalog route with category cards and nested sub-category lists for both inventory areas.
- [x] Move category and sub-category creation to Catalog; remove the duplicate management controls from Stockroom and Commissary without changing product workflows.
- [x] Update Purchasing documentation and project memory.
- [x] Verify Catalog navigation, both area filters, category creation UI, TypeScript, lint, and focused tests.

# Iteration 4

- [x] Add validated aggregate Available Stock adjustment to the authenticated product-edit transaction, applying its delta to one selected location while preserving reservations and other locations.
- [x] Add focused tests for aggregate stock calculations, selected-location increases/decreases, reservation protection, and catalog-only setup.
- [x] Update the shared Edit Product dialog with editable Available Stock and a stock-location selector; remove the Stockroom location filter and show Current Stock as total on-hand only in Stockroom.
- [x] Update Purchasing documentation and project memory.
- [x] Verify API/UI behavior, TypeScript, focused lint, and tests without changing existing inventory data.

# Iteration 5

- [x] Rename the Purchasing Catalog launcher and page to Categories.
- [x] Refactor category organization into Stockroom/Commissary tabs, category accordion rows, sub-category lists, and icon-only edit/add actions.
- [x] Add authenticated category and sub-category update APIs with focused validation tests.
- [x] Update Purchasing documentation and project memory.
- [x] Verify category create/edit flows in the browser, tests, TypeScript, and focused lint.

# Iteration 6

- [x] Add a clearly labeled category transfer action and confirmation dialog naming the destination area and affected category tree/products.
- [x] Add an authenticated, transactional endpoint to move the category, all sub-categories, and assigned products between areas while preserving stock rows and delivery history.
- [x] Reject destination category/product name conflicts without partial changes; add focused payload and conflict tests.
- [x] Update Purchasing documentation and project memory.
- [x] Verify transfer controls in both directions, conflicts, TypeScript, focused lint, and tests without changing existing inventory data.

# Iteration 7

- [x] Add a separate, globally unique auto-generated category number; backfill current categories, display it, and preserve it across edits and transfers.
- [x] Add an authenticated transactional category DELETE endpoint that rejects categories with products and removes empty categories with their sub-categories.
- [x] Add a confirmation-based Delete action to category rows with accessible status/errors and refresh behavior.
- [x] Add focused tests and update `TECHNICAL.md` and project memory.
- [x] Verify migration DDL/schema, deletion-rule tests, repository tests, TypeScript, and focused lint without deleting existing inventory data.
- [x] Apply both pending Purchasing migrations and verify Prisma reports the database schema is up to date.
- [x] Verify the Prisma engine with a read-only query, confirm `/login` responds with HTTP 200, and confirm the login API returns the expected 401 for a nonexistent test account.
- [x] Verify the Categories page and category APIs after authentication, without deleting existing categories.

# Iteration 8

- [x] Apply the pending category-number migration to the app database configured in `.env.local`, with user approval, and verify migration status.
- [x] Ensure category API failures return useful JSON feedback instead of a client-side JSON parse exception.
- [x] Verify authenticated category loading and displayed category numbers without modifying category or inventory records.

# Iteration 9

- [x] Add safe, area-scoped deletion for empty sub-categories with product counts, confirmation, and focused tests.
- [x] Remove the `#` prefix from category numbers throughout the Categories UI without changing stored numbers.
- [x] Replace Stockroom Edit, Move, and Deliver text actions with accessible icons; leave Commissary actions unchanged.
- [x] Add a confirmed Stockroom-only product delete action and API; block products with non-zero on-hand/reserved stock or delivery history.
- [x] Update Purchasing documentation and project memory; verify focused tests, TypeScript, lint, and browser behavior without deleting existing data.

# Iteration 10

- [x] Apply accessible icon actions, including Delete, to Commissary product rows.
- [x] Extend the authenticated product DELETE API to support area-scoped Commissary deletion with the same stock/history safeguards.
- [x] Update documentation; verify TypeScript, lint, and tests without deleting existing records.

# Iteration 11

- [x] Remove the Commissary Import Catalog UI, API, import helper, bundled workbook dataset, and dataset tests.
- [x] Remove only imported catalog-only products with no stock rows or delivery history and delete empty associated categories/sub-categories; verify existing database state before and after cleanup.
- [x] Update documentation and verify TypeScript, lint, tests, and remaining references.

# Iteration 12

- [x] Add an All tab that combines Stockroom and Commissary categories in one card while preserving the existing area tabs and actions.
- [x] Remove category numbers from Categories UI labels, confirmations, and notices without changing stored category numbers.
- [x] Limit product create/edit assigned branch/warehouse options to Stockroom and Commissary; preserve existing stock/delivery location selectors and allow unchanged legacy assignments during edits.
- [x] Add focused assigned-location validation tests and update Purchasing docs/memory.
- [x] Verify TypeScript, focused lint/tests, and attempt Categories/Commissary UI behavior; browser access redirected to login.

# Iteration 13

- [x] Initialize Categories with every category collapsed; preserve explicit expand/collapse and tab resets.
- [x] Keep the add-sub-category flow opening its parent category.
- [x] Document the default and verify type-check, lint, tests, and browser behavior where available; authenticated browser session loaded the route but remained on a hidden/loading workspace shell.

# Iteration 14

- [x] Refine the Stockroom stock button and both inventory Action columns; remove the Pending Deliveries KPI from Stockroom and Commissary.
- [x] Widen and update the Delivery creation dialog, including local current-date default, driver labels/methods, and default Pending status.
- [x] Replace inline delivery item rows with a repeatable area-filtered item-picker dialog and delivery item cards.
- [x] Add and validate additive delivery-method enum migration and API restrictions while preserving existing delivery records and status workflows.
- [x] Update documentation and add focused tests; repository tests (199), TypeScript, focused lint, and Prisma validation passed. Prisma generation was attempted but could not replace the locked Windows engine DLL while Next.js processes were active; generated client runtime and declarations contain the new enum values. Authenticated browser verification was unavailable because the session had expired.

# Iteration 15

- [x] Limit new Delivery destinations to the six approved branches in the UI and create API.
- [x] Refactor Add Delivery Item to select Stockroom/Commissary only, derive the corresponding source stock location, and filter eligible items by area and available stock.
- [x] Add the item filter toolbar, Description/Available/Quantity table headers, and Total Items/Total Quantity footer.
- [x] Add focused helper/API validation tests and update Purchasing docs/memory; repository tests (202), TypeScript, focused lint, and Prisma validation passed. Browser verification was unavailable because the session is expired.

# Iteration 16

- [x] Confirm the delivery-method migration was pending on the `.env.local` app database, apply only that additive migration, and verify migration status plus enum values.
- [x] Add visible pending-save feedback and prevent duplicate Delivery submissions while disabling dialog actions during the request.
- [x] Add focused coverage for all three allowed vehicle methods and update Purchasing documentation and project memory.
- [x] Verify all 202 repository tests, TypeScript, focused ESLint, Prisma validation, up-to-date migration status, and the live enum values. Authenticated browser save verification remains unavailable because the shared browser session is expired.

# Iteration 17

- [x] Remove active-branch-record gating from the six approved destination choices and create API; retain the destination allowlist. The configured DB lacked the Shangri-La branch record.
- [x] Add method-specific Driver Name behavior: manual text for Motorcycle; active 201 File Driver selector and delivery-only plus-button assignments for Van/Car.
- [x] Add authenticated minimal driver-candidate API, server-side employee revalidation, and focused input/filter tests without a schema migration.
- [x] Update Purchasing documentation and memory; all 204 repository tests, TypeScript, focused ESLint, and Prisma validation pass. Browser verification remains unavailable because the session is expired.

# Iteration 18

- [x] Add Asia/Manila creation-date delivery numbers with concurrency-safe per-day sequencing and backfill existing deliveries.
- [x] Add View and Pending-only Edit actions, with atomic edit validation and stock-reservation reconciliation for all delivery fields and items.
- [x] Remove employee codes from driver choices, filter already-assigned drivers, and retain the assigned driver selection.
- [x] Align Driver Name and Scheduled Date fields.
- [x] Add focused tests and update Purchasing documentation and project memory; verify schema validation, tests, TypeScript, and lint.

# Iteration 18

- [x] Add Asia/Manila creation-date delivery numbers with concurrency-safe per-day sequencing and backfill existing deliveries.
- [x] Add View and Pending-only Edit actions, with atomic edit validation and stock-reservation reconciliation for all delivery fields and items.
- [x] Remove employee codes from driver choices, filter already-assigned drivers, and retain the assigned driver selection.
- [x] Align Driver Name and Scheduled Date fields.
- [x] Add focused tests and update Purchasing documentation and project memory; verify schema validation, tests, TypeScript, and lint.
- [x] Apply `20261119130200_add_delivery_numbers` to both confirmed databases and verify backfilled numbers and migration status.
- [x] Regenerate the standard Prisma client after stopping the approved workspace process; verify runtime queries on both databases.
