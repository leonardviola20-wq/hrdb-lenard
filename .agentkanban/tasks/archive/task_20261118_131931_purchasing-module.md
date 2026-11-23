---
title: Purchasing & Inventory Module
lane: plan
created: 2026-11-18T13:19:31+08:00
updated: 2026-11-18T13:19:31+08:00
description: Plan and implement a multi-branch purchasing and inventory module.
---

## Conversation

### user

plan

### agent

## Iteration 13 implemented

- Categories now initializes its expanded-category set empty, and selecting All, Stockroom, or Commissary resets it to empty. Manual expansion remains available; adding a sub-category still expands its parent.
- Updated `TECHNICAL.md` and project memory.
- Validation passed: `npx tsc --noEmit`, focused ESLint, all 197 tests, and targeted whitespace check. The browser session reached `/purchasing/catalog` and the categories API returned three records, but the page remained stuck on a hidden/loading workspace shell, so interactive UI verification was unavailable.

### user

Additional plan: change the required “Assigned Branch / Warehouse” field to offer only Stockroom and Commissary.

### agent

## Plan addition: limit assigned-location choices

- In product creation and editing, change the required **Assigned Branch / Warehouse** selector to exactly two options: **Stockroom** and **Commissary**.
- Update server-side product create/edit validation to accept these two values and reject other assigned-location values, while preserving the current inventory-area scoping, stock adjustment protections, and saved records.
- Limit this change to the assigned-location field. Delivery destination/source selectors and stock-location adjustment controls continue to use their existing branch/location choices.
- Verify create/edit selector options and API validation; run focused tests, TypeScript, and lint.

Assumption: “Assigned Branch / Warehouse” refers to the product create/edit field only; delivery and stock movement locations are not being reduced to two options.

### user

Plan revision: keep the Stockroom and Commissary tabs; add an All tab that shows all categories.

### agent

## Plan revision: add an All tab

- Keep the existing Stockroom and Commissary tabs and add an **All** tab; do not remove either area tab.
- In All, show Stockroom and Commissary categories together in the same card, grouped under labeled area sections so duplicate category names remain clear. Provide an Add Category action in each section, pre-scoped to that area.
- In Stockroom and Commissary tabs, retain the current area-filtered card and Add Category behavior.
- Remove category numbers from visible category rows, delete labels, confirmations, and notices; preserve stored category numbers and API data.
- Preserve category/sub-category edit, delete, transfer, expand/collapse, counts, confirmations, and existing safeguards. No schema or API changes are expected.
- Verify all three tabs, area-specific creation and actions, plus TypeScript and focused lint.

This revision replaces the earlier plan to remove the Stockroom and Commissary tabs. Say **implement** when ready.

### user

Additional plan: remove the category number from the Categories UI.

### agent

## Plan refinement: hide category numbers in Categories

- Extend the unified Categories-card plan to omit category numbers from category rows and all category delete labels, confirmations, and notices in the Categories UI.
- Keep category numbers in the database and API unchanged; this is a display-only change.
- Continue distinguishing categories with the Stockroom and Commissary section headings in the shared card.

Say **implement** when ready to apply both plan items.

### user

Plan: Remove the Stockroom and Commissary tabs from Categories and consolidate categories in one card.

### agent

## Plan: Unified Purchasing Categories card

- Remove the inventory-area tabs and render both Stockroom and Commissary categories together in the existing single card.
- Keep clear Stockroom and Commissary section headings within that card so similarly named categories remain distinguishable.
- Place an Add Category action in each area section; each action opens the existing form pre-scoped to its area. Preserve category/sub-category edit, delete, transfer, expand/collapse, counts, and confirmations.
- Remove the selected-area filter/state from the Categories workspace. Continue loading both areas from the existing categories API; no schema or API changes are expected.
- Verify both areas render in the unified card, each Add Category action uses the correct area, and existing category actions still work; run focused lint and TypeScript checks.

Assumption: “one card” means one shared outer card with separate labeled area sections inside it. When ready, say **implement**.

### user

Additional plan: remove the Back button on the Purchasing page, inspect the attached item workbook, and categorize the items.

### agent

## Additional plan: Purchasing navigation and Commissary item categorization

### Purchasing Back control

- Remove the Back button from the `/purchasing` launcher only; it is the top-level Purchasing landing page and should not show a route-back action.
- Retain Back controls on `/purchasing/stockroom`, `/purchasing/commissary`, and `/purchasing/delivery`, where they return to the Purchasing launcher.
- Keep all Purchasing routes full-width.

### Workbook review

- Workbook: `C:\Users\Lenard\Desktop\item.xlsx`, sheet `item`.
- It contains one populated column and 217 nonblank product-name rows.
- Repeated `ITEM` labels and blank rows are section/page headers, not category names or products.
- The workbook contains names only; it does not specify SKU, UoM, initial quantity, reorder level, cost, branch, or stock level.
- Preserve the source spelling/casing when importing; do not silently correct abbreviations or presumed typos.

### Proposed Commissary category and sub-category mapping

Create these categories and sub-categories within the `COMMISSARY` inventory area, and place the workbook names under them:

1. **Prepared Foods**
   - Dips & spreads: `HUMMUS PLAIN`, `HUMMUS BELL`, `HUMMUS SUGAR B`, `HUMMUS PESTO`, `MOTABAL`, `MIRZA`.
   - Appetizers & prepared sides: `SAMBUSEH`, `FALAFEL`, `MUSAKA`, `SOUP`, `KORESH BADENJAN`, `GOURMEH SABZI`, `DIZI`, `PALAK PANEER`.
   - Breads & dough: `ROTI BREAD`, `PITA BREAD`, `PIZZA DOUGH`, `SAMBUSEH WRAP`.
   - Prepared beef: `BEEF BIRYANI`, `BEEF CURRY`, `BEEF BAMIYA`, `KEEMA`.
   - Prepared chicken: `CHICKEN CURRY`, `CHICKEN BIRYANI`, `ZERESH CHICKEN`, `CHIX SCHINITZEL`, `LEMON CHICKEN`, `SAFRON CHICKEN`, `ROYAL JOOJEH`, `CHICKEN BARG`, `GROUND CHICKEN`, `R. JOOJEH PREMIUM`, `BUTTER CHICKEN`.
2. **Meat & Poultry**
   - Beef & offal: `ACK ( WAGYU )`, `OX BRAIN`, `BF SHISH PREMIUM`, `TENDERLOIN`, `BEEF SHISH`, `BEEF BARG`, `GROUND BEEF`.
   - Lamb: `LBR`, `LBL`, `LBXL`, `LBXXL`, `LAMB RACK FULL`, `SAFRON LAMB`, `LAMB BARG`, `LAMB SHISH`, `A. SHISHLIK REGULAR`, `A. SHISHLIK SINGLE`, `SHANDIZ`, `GROUND LAMB`.
   - Chicken products remain in Prepared Foods above; only split them into a raw/poultry sub-category if the owner confirms the source list describes raw stock rather than prepared items.
3. **Seafood**
   - Fish & seafood: `QALYE MIGU`, `MIGU TANOORI`, `FISH FOR CURRY`, `MAHI KABAB`, `SALMON`, `MAHI MARINATION`.
4. **Vegetables & Herbs**
   - Vegetables: `LETTUCE`, `CABBAGE`, `CARROTS`, `CAULIFLOWER`, `CHICHARO`, `CUCUMBER`, `EGGPLANT`, `F. GARLIC`, `G. CHILI`, `G. BELL`, `RED ONION`, `WHITE ONION`, `P. BAGUIO`, `RADDISH`, `TOMATO`, `ZUCCHINNI`, `LOLLOROSA`, `SITAW`, `CORN`, `VEGGIE SHISH`.
   - Fresh herbs: `PARSLEY`, `F. MINT`, `ARAGULA`, `CELANTRO`.
5. **Fruits**
   - Fresh fruit: `CALAMANSI`, `MANGO`, `DALANDAN`, `ORANGE`, `LEMON`, `APPLE`, `WATERMELON`, `POMELO`.
6. **Rice & Grains**
   - Rice: `TOMATO RICE`, `GARLIC RICE`, `CHIVES RICE`, `CELERY RICE`, `DILL RICE`, `RAISIN RICE`, `C. ONION RICE`, `BASMATI RICE`.
   - Grains: `CRACK WHEAT`.
7. **Bakery & Desserts**
   - Cakes & desserts: `DATE CAKE`, `FIG ORANGE CAKE`, `PISTACIO BAKLAVA`, `ALMON BAKLAVA`.
8. **Dairy & Chilled**
   - Cheese & dairy: `FETA CHEESE`, `MONZARELLA CHEESE`, `YOGURT`, `BUTTER`, `COOKING CREAM`, `EVAP`, `NESTLE CREAM`, `PARMESAN CHEESE`.
9. **Sauces, Condiments & Seasonings**
   - Sauces: `BIRYANI SAUCE`, `QALYE SAUCE`, `POLO SAUCE`, `CURRY SAUCE`, `TANOORI SAUCE`, `WHITE SAUCE`, `PINK SAUCE`, `A. SALAD SAUCE`, `GARLIC SAUCE`, `CHILI SAUCE`, `ROTI SAUCE`, `MAKSI SAUCE`, `CUP SAUCE`.
   - Condiments & oils: `BLACK OLIVES`, `CAPERS`, `KITCHAP`, `OLIVE OIL`, `SOY SAUCE`, `TAMICON`, `VINEGAR`, `MAHI MARINATION`.
   - Seasonings: `GROUND PEPPER`, `SUMAC`, `MINT POWDER`, `DILL POWDER`, `AROMAT`, `BAKING POWDER`, `BEEF BROTH`, `CHICKEN POWDER`, `CARDAMON SEED`, `CINAMON`, `CLOVES`, `I-SALT`, `R- SALT`, `TURMERIC`.
10. **Dry & Pantry Goods**
   - Baking, grains & staples: `BREADCRUMBS`, `BROWN SUGAR`, `D. COCONUT`, `FLOUR`, `NUTS`, `PAPADAM`, `PASTA`, `RAISIN`, `WHITE SUGAR`, `HONEY`.
   - Seeds & dried fruit: `ZERESH RAISIN`, `DRIED FRUITS`, `SESAME SEEDS`, `WALNUTS`.
11. **Beverages**
   - Soft drinks & water: `COKE REGULAR`, `COKE ZERO`, `SPRITE`, `SUMMIT`, `S. PELIGRINO`, `PERRIER`, `SCHWEPPES`.
   - Tea & coffee: `LOOSE TEA`, `GREEN TEA`, `BLACK TEA`, `TURKISH COFFEE`, `NESPRESSO`.
   - Alcoholic beverages: `RED WINE`, `WHITE WINE`, `HEINEKEN`, `STELLA`, `TSING- TAO`, `CORONA EXTRA`.
   - Syrups & concentrates: `STRAWBERRY SYRUP`, `LEMON CON.`, `ORANGE CON.`, `ROSE WATER`, `REAL LEMON`, `POMEGRINATE`.
12. **Packaging & Disposables**
   - Tissue & cleaning disposables: `SET UP TISSUE`, `PAPER TOWEL`, `FOLDED TISSUE`, `TISSUE ROLL`, `GARBAGE BAG`, `D. GLOVES`.
   - Takeout packaging: `FOIL`, `FOIL T.BOXE`, `CLEAR PLASTICK`, `ICE CANDY PLASTICK`, `PLASTICK ROLL`, `ARYA BAG`, `B. BAG ( S )`, `B. BAG ( L )`, `SANDO BAG ( S )`, `SANDO BAG ( M )`, `SANDO BAG ( L )`.
   - Utensils & serving items: `D. SPOON`, `D. FORK`, `B- STRAW`, `MINT TOOTHPICK`.
   - Packaging codes to verify before assigning exact item type: `RE 500`, `RE 650`, `RE 1600`, `RE 2500`, `RO 10`, `RO 16`, `SQ 1000`, `BT3`.

### Names needing owner review

Do not silently expand or rename the following ambiguous abbreviations. Keep the source name and place them in a temporary **Needs Review** sub-category until confirmed:

- `ZABAN`
- `LBR`, `LBL`, `LBXL`, `LBXXL` (provisionally grouped under Lamb based on neighboring entries)
- `P. BAGUIO`
- `SMP`, `SML`
- `RE 500`, `RE 650`, `RE 1600`, `RE 2500`, `RO 10`, `RO 16`, `SQ 1000`, `BT3` (provisionally grouped under Packaging)
- `LEILA`
- `ACK ( WAGYU )` (Wagyu is recognizable, but preserve and confirm the `ACK` prefix)

Avoid duplicate product creation when importing: compare trimmed names case-insensitively within Commissary, show duplicate/conflict rows for review, and retain any duplicate source rows in the import report instead of silently dropping them.

### Data required before inventory is stock-managed

Because the workbook supplies no SKU, UoM, initial quantity, reorder level, unit cost, or location, the import plan is to categorize product names first and not fabricate stock or purchase values. Before creating stock-managed product records, either collect these fields or approve explicit import defaults; initial stock should otherwise remain zero and clearly identified as not provided.

### Proposed implementation phases

1. Remove Back from `/purchasing` only; retain Back on child workspace pages.
2. Create and review the Commissary category/sub-category tree above.
3. Add a validated workbook-import workflow for Commissary item names, using `ITEM`/blank rows as separators.
4. Show a preview with item-to-category mapping, ambiguous items, and duplicate matches before saving.
5. Preserve source names exactly and do not create stock quantities from the names-only workbook.
6. Resolve UoM/default requirements before importing these names as active stock-managed products.
7. Verify counts, category assignments, duplicates, full-width layout, and Back navigation.

This is a plan only; no code or TODO checklist has been changed.

### user

### agent

Categorization audit notes: keep each workbook row in exactly one sub-category. `VEGGIE SHISH` belongs under Prepared Foods, not produce; `MAHI MARINATION` belongs under Sauces/Condiments, not Seafood; `GROUND CHICKEN` belongs under Meat & Poultry. Add `COOKING OIL` under Condiments & Oils.

The only import decision not supplied by the workbook is how to represent product rows before unit of measure and stock values are known; implementation should not guess those fields.

### user

Import handling: catalog-only; allow missing UoM and create no stock rows.

### agent

Decision recorded: import the 217 workbook names into the Commissary catalog as catalog-only products. UoM remains unset until supplied, and the import creates no stock rows or opening quantities. The import preview must retain the categorized mapping and surface names requiring review.

### user

### agent

Refinement implementation is complete:

- `/purchasing` is now a full-width launcher for Stockroom, Commissary, and Delivery.
- `/purchasing/stockroom` contains the Stockroom inventory workspace.
- `/purchasing/commissary` contains the area-scoped Commissary workspace.
- `/purchasing/delivery` contains a dedicated mixed-area delivery workspace.
- Purchasing categories, sub-categories, products, and delivery items now carry inventory-area scope.
- Migration `20261118134742_scope_purchasing_inventory_areas` was applied; existing purchasing records default to Stockroom.

### Verification

- `npx tsc --noEmit` passed.
- Purchasing-scoped ESLint passed.
- Purchasing tests passed within the existing test suite.
- `npm run build` passed and includes `/purchasing`, `/purchasing/stockroom`, `/purchasing/commissary`, and `/purchasing/delivery`.
- Prisma migration status reports the database schema is up to date.

### agent

Planning is complete. No implementation or TODO checklist changes were made in this turn. The refined implementation scope is documented above, including full-width pages, the `/purchasing/stockroom`, `/purchasing/commissary`, and `/purchasing/delivery` routes, and area-scoped inventory data.

### agent

## Refinement plan: full-width Purchasing workspaces

### Global page layout decision

- Every new/refined page must use the full available page width.
- Remove the `mx-auto` and `max-w-7xl` content constraint from the Purchasing landing and child routes.
- Content must start at the left page gutter and stretch across the remaining app width, including tables and modals.
- The existing global shared app/page-card behavior remains unchanged; this refinement is route-width behavior, not a redesign of the application shell.
- Page headers, KPIs, filter toolbars, tables, and action surfaces must share the same full-width gutter.

### Purchasing navigation structure

Convert `/purchasing` from the current inventory page into a Purchasing launcher/page.

- Route: `/purchasing`
- Purpose: show three primary navigation buttons/cards:
  - **Stockroom**
  - **Commissary**
  - **Delivery**
- The existing Purchasing inventory/dashboard page moves to `/purchasing/stockroom`.
- `/purchasing/stockroom` retains the current stockroom inventory implementation, monitoring, category/sub-category management, product management, filters, KPIs, and stock actions.
- `/purchasing/commissary` is a new full-width inventory workspace using the same category/sub-category and product-management format.
- `/purchasing/delivery` is a full-width delivery operations page for dispatches involving Stockroom and Commissary items.
- Sidebar navigation continues to point to `/purchasing` and remains active for all `/purchasing/...` routes.
- Page access remains `/purchasing`; no separate page-permission values are needed unless the user later requests per-section access.

### Stockroom move

- Move the current `PurchasingWorkspace` inventory behavior to `/purchasing/stockroom`.
- Rename only the visible page/workspace context to **Stockroom**.
- Preserve:
  - category/sub-category management
  - product/SKU creation
  - search and cascading filters
  - branch/location and stock status filters
  - stock KPIs
  - responsive inventory table
- Remove Stockroom-only category/product/delivery surfaces from the root `/purchasing` launcher.
- Keep `/purchasing` as a navigational landing page rather than duplicating the Stockroom table.
- Preserve direct/legacy behavior where practical through a redirect from `/purchasing`? No: the root is now the launcher, so no inventory redirect is recommended.

### Commissary page

Create `/purchasing/commissary` with the same category/sub-category management format used by Stockroom.

- Add full-width page header with **Commissary** title and concise inventory description.
- Reuse the category/sub-category modal pattern.
- Reuse the product modal pattern.
- Fields and behavior remain consistent:
  - parent category
  - sub-category
  - product name
  - SKU
  - initial quantity
  - unit of measure
  - reorder level
  - unit cost
  - assigned branch/warehouse
- Visible KPIs include:
  - total Commissary products
  - categories/sub-categories
  - low-stock items
  - out-of-stock items
- Add search, category/sub-category, location, and stock-status filters.
- Add a responsive full-width inventory table.
- Add a row action to initiate Delivery with the selected Commissary product.
- Category, sub-category, and product records must be visibly/scoped by inventory area as `COMMISSARY` versus `STOCKROOM`.

### Delivery page

Create `/purchasing/delivery` as a dedicated full-width operations page.

- Replace the Stockroom-only embedded recent-deliveries section and modal-only entry with a complete delivery workspace.
- Add delivery toolbar actions:
  - **New Delivery**
  - search/filter for destination branch, source area, status, and scheduled date
- Add a full-width delivery table/list containing:
  - delivery ID
  - source area
  - destination branch
  - scheduled date
  - method
  - status
  - item count
  - quantity summary
  - courier/details
- Opening a delivery row provides status transitions and details.
- `New Delivery` opens the existing multi-item delivery flow.
- Item selection can include both:
  - Stockroom products
  - Commissary products
- Each item row records the source inventory area, source branch/location, product, and quantity.
- Available stock must be computed within the selected source area and location.
- Stockroom and Commissary same-SKU or same-name items must remain separately identifiable.
- Preserve validation:
  - source and destination differ
  - valid active branch
  - positive quantities
  - no duplicate product/source-area/source-location lines
  - no over-allocation of available stock
  - valid delivery status and transition
- Preserve atomic stock reservation/deduction/delivery/cancellation behavior.
- Direct Supplier drop-ships remain separate from source stock but add destination stock when delivered.

### Data-model refinement

Add an inventory area discriminator to purchasing data without duplicating the entire schema:

- `PurchasingInventoryArea`: `STOCKROOM | COMMISSARY`
- Add `inventoryArea` to:
  - `PurchasingCategory`
  - `PurchasingSubCategory`
  - `PurchasingProduct`
- Update unique constraints:
  - category uniqueness should be area-scoped (`inventoryArea`, `name`)
  - sub-category uniqueness should remain category plus name within the category hierarchy
  - SKU uniqueness remains unique globally, or should be explicitly changed to area+SKU if cross-area duplicate SKU is required
- Add `sourceInventoryArea` to `PurchasingDeliveryItem`.
- Update API queries and mutations to accept the inventory area.
- Existing purchasing rows created before this refinement migrate to `STOCKROOM` by default.
- Branch stock remains keyed by product plus branch/location; the source area's product scope is still retained by product.

If two departments may intentionally reuse identical SKUs, the planned default is to keep SKU globally unique so item ambiguity is eliminated. This should be confirmed during implementation if cross-area duplicate SKUs are required.

### API and route changes

- Add:
  - `app/purchasing/stockroom/page.tsx`
  - `app/purchasing/commissary/page.tsx`
  - `app/purchasing/delivery/page.tsx`
- Add loading states for all three child routes.
- Reuse existing purchasing API endpoints with an `inventoryArea` or route-query scope.
- Add dedicated delivery list/details support if the current single inventory response is not sufficient.
- Keep mutations authenticated and server-validated.
- Preserve page refresh behavior after category, product, or delivery mutations.

### UI component split

- Extract or generalize:
  - `purchasing-launcher.tsx`
  - `inventory-workspace.tsx`
  - `inventory-category-modal.tsx`
  - `inventory-product-modal.tsx`
  - `delivery-workspace.tsx`
  - `delivery-modal.tsx`
- A shared inventory workspace component should accept `inventoryArea`, title, and loading/filter configuration.
- Stockroom and Commissary should share UI/behavior while preserving independent scoped data.
- Delivery should query both areas, not assume only Stockroom.
- Table and modal widths should fill the available page rather than introducing new max-width containers.

### Implementation phases

1. Update Prisma with inventory-area scope and migrate existing purchasing records to `STOCKROOM`.
2. Convert `/purchasing/page.tsx` into a full-width three-button launcher.
3. Move the current inventory workspace to `/purchasing/stockroom/page.tsx` and remove nested max-width constraints.
4. Create the scoped Commissary inventory page using shared inventory components.
5. Create the dedicated full-width Delivery page and move the embedded delivery modal/list into it.
6. Update delivery API validation and stock transitions to include source inventory area.
7. Update sidebar active behavior for child routes and loading/error states.
8. Update `TECHNICAL.md` and purchasing tests.
9. Verify every route at desktop and mobile widths and confirm no centered-page wrapper remains.

### Testing additions

- Verify `/purchasing`, `/purchasing/stockroom`, `/purchasing/commissary`, and `/purchasing/delivery` render and route correctly.
- Verify Stockroom and Commissary categories/products remain isolated.
- Verify existing records default to Stockroom in the migration.
- Verify delivery items can combine Stockroom and Commissary products.
- Verify available stock is computed in the correct source area/location.
- Verify no stock is reserved/deducted twice across status transitions.
- Verify global or scoped SKU behavior matches the final schema decision.
- Verify full-width layout has no route-specific `mx-auto`/`max-w-*` wrapper.
- Run purchasing ESLint, targeted tests, TypeScript, and build checks.

No code or TODO checklist changes are included in this planning turn.

### user

@kanban /implement

Read the purchasing module specification and produce an implementation plan.

### agent

## Planning brief

Build the purchasing module as a first-class HRDB workspace feature, using the existing Next.js App Router, Prisma/PostgreSQL, Tailwind UI, sidebar, page-access, and system-category patterns.

## Requirements to implement

1. Add a Purchasing workspace at `/purchasing`.
2. Add a Purchasing sidebar entry with a shopping/package icon.
3. Add `/purchasing` to page-access configuration and route authorization.
4. Provide inventory KPIs and searchable/filterable inventory monitoring.
5. Support category and sub-category CRUD for organizing products.
6. Support product creation and inventory fields.
7. Support branch delivery creation and status tracking.
8. Prevent invalid stock operations with server-side validation and transaction-safe stock updates.
9. Add loading and error states consistent with the existing application.

## Existing-project decisions

- Reuse active `EmployeeCategory` rows with `type: "BRANCH"` as the destination/source branch list instead of introducing a duplicate branch registry.
- Reuse the existing `PageAccessHref` and sidebar filtering pattern for the Purchasing route.
- Use server-rendered or server-action-backed data loading where it fits the app, with the Prisma generated client as the database boundary.
- Keep deliveries auditable. Do not silently mutate stock from the UI: create delivery items and apply stock changes atomically from server actions or API routes.
- Use exact decimal pricing with Prisma `Decimal` rather than JavaScript floating-point currency values.

## Proposed Prisma schema

Add purchasing enums and models to `prisma/schema.prisma`, plus a migration:

- `PurchasingCategory`
  - unique name
  - optional code
  - optional description
  - active status
  - timestamps
  - sub-categories relation
- `PurchasingSubCategory`
  - category relation
  - name
  - optional code
  - optional description
  - active status
  - timestamps
  - unique category/name constraint
- `PurchasingProduct`
  - SKU
  - name
  - category/sub-category relations
  - unit
  - reorder level
  - unit cost
  - source/assigned location stored as the existing branch category name
  - timestamps
- `PurchasingStock`
  - product relation
  - branch/location name
  - on-hand quantity
  - reserved quantity
  - timestamps
  - unique product/location constraint
- `PurchasingDelivery`
  - destination branch/location
  - delivery method enum
  - status enum
  - scheduled date
  - optional courier details and notes
  - timestamps
  - items relation
- `PurchasingDeliveryItem`
  - delivery and product relations
  - quantity
  - source branch/location

Stock policy recommendation:

- `PENDING`: reserve quantity at the source and make it unavailable for other deliveries.
- `IN_TRANSIT`: move quantity from reserved/source stock and do not treat it as source stock; destination stock is added only on `DELIVERED`.
- `DELIVERED`: finalize delivery and add quantity to destination stock.
- `CANCELLED`: release pending reservations; do not duplicate stock additions or deductions.
- Repeated status changes must be idempotent and guarded to prevent double-reservation or double-stock movement.

## Route and component structure

- `app/purchasing/page.tsx`: inventory page and initial server-fetched data.
- `app/purchasing/loading.tsx`: route-level loading state.
- `app/purchasing/actions.ts`: validated server actions or data mutations.
- `app/purchasing/_components/inventory-table.tsx`: table, search, filters, stock badges, and row actions.
- `app/purchasing/_components/category-modal.tsx`: category/sub-category tabs and quick creation flow.
- `app/purchasing/_components/product-modal.tsx`: cascading category/sub-category form and SKU suggestion.
- `app/purchasing/_components/delivery-modal.tsx`: destination, method, scheduled date, item rows, status, and notes.

## Implementation phases

### 1. Foundation and access

- Add page access option and default/authorized route behavior.
- Add sidebar `Purchasing` entry and active-route handling.
- Add Prisma models, enums, indexes, constraints, and migration.
- Define shared purchasing types and validation/result helpers.
- Add `loading.tsx` and route-level access checks.

### 2. Category and sub-category management

- Load active categories/sub-categories.
- Add create and update actions.
- Enforce unique category names and unique sub-category names per parent.
- Support quick sub-category creation from the product modal.
- Keep inactive records from appearing in new-entry dropdowns while preserving historical data.

### 3. Product and stock management

- Add product modal fields and cascading category/sub-category behavior.
- Generate an SKU suggestion from category/sub-category codes plus the next sequence.
- Reserve the SKU uniqueness check to the server.
- Create initial per-location stock atomically with the product.
- Calculate stock status:
  - out of stock: available quantity is zero
  - low stock: available quantity is above zero and at or below reorder level
  - in stock: available quantity is above reorder level

### 4. Inventory dashboard

- Add KPI cards for products, category/sub-category count, low/out-of-stock alerts, and pending deliveries.
- Add text search by name/SKU.
- Add cascading category/sub-category filters.
- Add branch/location and stock-status filters.
- Add responsive table behavior consistent with existing HRDB screens.
- Add row action to open the delivery modal preselected to that product.

### 5. Delivery workflow

- Add delivery form and multi-row product selection.
- Load available stock for the selected source location.
- Validate quantity, source, destination, date, and required courier details.
- Create delivery items and apply the status policy atomically.
- Provide status transitions and cancellation.
- Prevent destination equal to source, duplicate delivery lines, zero quantities, and over-allocation.
- Refresh inventory immediately after mutations.

## Validation and testing

- Add focused unit tests for:
  - category/sub-category uniqueness and cascading validation
  - SKU generation and uniqueness
  - stock status calculation
  - reservation, in-transit, delivered, and cancelled transitions
  - idempotent status transitions
  - no negative stock or over-reservation
  - delivery quantity and branch validation
- Run the smallest relevant test and lint/build checks after implementation.
- Verify Prisma migration against the existing PostgreSQL schema.

## Assumptions requiring confirmation only if behavior differs

- Branches and warehouses come from active `EmployeeCategory` rows of type `BRANCH`, including `Warehouse` and `Office` where configured.
- "Main Warehouse" is the default assigned location when no location is explicitly selected.
- Pending deliveries reserve stock rather than deducting available stock.
- Direct supplier drop-ships do not deduct source warehouse stock but still add stock to the destination when delivered.

### user

@kanban /todo

### agent

Implemented the purchasing and inventory module:

- Added `/purchasing`, sidebar/page-access integration, and loading state.
- Added Prisma purchasing models, migration, constraints, and generated the Prisma client.
- Added authenticated inventory, category, sub-category, product, delivery, and delivery-status API routes.
- Added category/sub-category, product, inventory dashboard/filter, and branch delivery UI.
- Applied migration `20261118131931_add_purchasing_module`; Prisma reports all migrations applied.
- Added purchasing stock/SKU helper tests.
- Updated `TECHNICAL.md`.

Verification:
- `npx tsc --noEmit` passed.
- Purchasing-focused ESLint passed.
- Purchasing tests passed as part of the 176-test suite.
- `npm run build` passed.
- Repository-wide lint still reports unrelated existing violations outside the purchasing implementation.

### user

Plan: fix font colors, make text readable, then apply the rule globally.

### agent

## Plan: Global readable text colors

### Goal

Make user-facing text readable and consistent throughout the application, not only on Purchasing pages. Keep semantic accent colors where they communicate status or action, while ensuring text/background contrast remains accessible.

### Existing convention

The repository's `.clinerules` already requires:

- Primary headings and values: `text-slate-900` or equivalent.
- Body, secondary, labels, and table data: `text-slate-700` or darker.
- `text-slate-400`, `text-slate-500`, and `text-slate-600` only for decorative hints/placeholders/aria micro-copy, not required content.
- Preserve colored semantic UI only where it remains legible against its surface.

Global CSS currently sets inherited body colors, but explicit Tailwind text utilities override inheritance. Therefore, a body-only color change cannot meet the request; the plan includes both global tokens/defaults and an application-wide audit of explicit text classes.

### Implementation plan

1. Establish global text tokens in `app/globals.css` for primary, body/secondary, muted, and inverse text, aligned with the existing dark-slate convention.
2. Set body foreground and sensible inherited colors for common readable content such as paragraphs, list items, table cells, and form labels, without overriding intentionally styled controls, links, status badges, or inverse text.
3. Audit `app/`, `components/`, and shared styles for low-contrast text utilities and hard-coded light foreground colors.
4. Replace low-contrast text used for required content—especially table values, names, field labels, metadata needed to interpret records, and navigation—with the appropriate dark-slate token/class.
5. Keep placeholders, decorative icons, disabled controls, status indicators, colored chart series, and white-on-dark action surfaces semantically distinct; adjust their backgrounds or foregrounds together if contrast is insufficient rather than flattening every color to gray.
6. Preserve component-specific visual hierarchy and existing accent colors; avoid broad CSS `!important` selectors or selectors that erase status meanings.
7. Update `.clinerules` and relevant `TECHNICAL.md` guidance to make the global rule and exceptions explicit for future pages.

### Acceptance and verification

- Normal-size required text meets at least WCAG AA contrast (4.5:1); large text meets at least 3:1.
- Required data, labels, table cells, and navigation do not use light-gray text.
- Placeholders and decorative micro-copy may remain muted when still readable.
- Status badges, alerts, charts, links, and inverse button text retain their semantic color intent and readable contrast.
- Search affected code for remaining prohibited low-contrast utility use and review each remaining match by role.
- Run ESLint, TypeScript, tests, and production build; review key pages including purchasing, employees, reports, loans, attendance, and settings.

This is a planning-only response; no code or TODO checklist has been changed.

### user


### user

Implement the approved refinement changes.

### agent

Implemented the Purchasing refinement:

- Removed Back from the `/purchasing` launcher; child routes retain their Back controls.
- Added a Commissary catalog preview/import for all 217 exact workbook names, with 13 main categories, 28 sub-categories, generated SKUs, duplicate reporting, and 18 items flagged under `Needs Review`.
- Imported 217 catalog-only products into the local app database. All 217 have no UoM or branch, and the import created zero stock rows. The importer skips existing names and is idempotent.
- Catalog-only rows are visibly distinct, excluded from delivery selection, and rejected by the delivery API until configured.
- Added global primary/body/muted/inverse text tokens and raised slate/gray text utilities 400–600 while leaving semantic status/accent colors intact. Contrast against white is 17.85:1, 10.35:1, and 7.58:1 for primary/body/muted.
- Updated `.clinerules`, `TECHNICAL.md`, project memory, and the refinement checklist.
- Applied the pending Purchasing migrations to the local app database.

Verification: TypeScript passed; focused ESLint passed; all 179 project tests passed; the database reports migrations up to date; catalog preview displayed 217 rows with 217 already present, no duplicate source names, and 18 review items; global computed text color was verified in the running browser. Direct fresh-client database query confirmed the Commissary inventory loads.

Runtime caveat: the already-running Next.js development server still returns 500 from `GET /api/purchasing` because it retained the pre-migration Prisma client. `npx prisma generate` could not replace the locked Windows query-engine DLL (`EPERM`), and a production build was not run while that server is active. Stop the dev server, run `npx prisma generate`, then restart it to complete the remaining runtime/build verification.

### user

Plan: add actions to update products and assign them to Stockroom or Commissary.

### user

Additional plan: move the Delivery button to the first position.

### agent

## Plan: Editing and reassigning purchasing items

### Goal

Let users maintain products from either inventory workspace and change an item's inventory area without confusing area assignment with its physical stock location. Reorder the Purchasing launcher so Delivery is first.

### Proposed implementation

1. Add row actions in Stockroom and Commissary for **Edit** and **Move to [other area]**. Keep the existing delivery action for stock-managed products; catalog-only products remain non-deliverable.
2. Add a focused product editor for name, SKU, category/sub-category, unit, assigned branch, reorder level, and unit cost. Validate edits server-side and keep existing SKU uniqueness behavior. For catalog-only items, allow them to remain catalog-only or explicitly complete setup; do not create stock rows or opening quantities merely by editing or reassigning them.
3. Add an area-assignment dialog that validates the destination area and assigns valid destination category/sub-category relations. Reuse an exact category/sub-category match in the destination area; create that matching pair if absent, while allowing the user to select another destination classification.
4. Implement authenticated `PATCH /api/purchasing/products/[id]` operations and apply product field edits and area/category reassignment transactionally. Reject missing or cross-area category relationships and SKU conflicts with clear errors. Detect a same-name product in the destination area and stop rather than merging records.
5. Preserve delivery history and its recorded source-area value. Do not silently change stock quantities or locations during area reassignment; existing stock rows and reservations remain attached to the product. A catalog-only product stays catalog-only until explicitly configured.
6. Put **Delivery** first in the `/purchasing` launcher, followed by Stockroom and Commissary.
7. Add focused tests for product validation, area-scoped category assignments, catalog-only preservation, and duplicate conflicts; verify both workspaces, delivery eligibility, authorization, TypeScript, lint, and migration status. No schema migration appears necessary with the current area/category and catalog-only fields.

### Clarification

The user confirmed that moving a stock-managed product should preserve its existing stock, reservations, and branch locations. Reassignment changes the product's area/category classification only; it does not adjust quantities or move physical stock.

### user

Confirmed: preserve stock quantities, reservations, and branch locations during area reassignment.

### agent

The plan now includes the approved stock-preservation behavior and the Delivery-first launcher order. No implementation or TODO checklist has been started.

### user

Implement.

### agent

Implemented the approved Purchasing item actions and launcher order:

- Added Edit and Move actions to product rows in Stockroom and Commissary, retaining Deliver for stock-managed products.
- Added authenticated `PATCH /api/purchasing/products/[id]` operations with server-side validation and transactions for editing, catalog-only setup, and area assignment.
- Catalog-only items remain stockless unless the user explicitly sets them up as stock-managed; setup creates a zero-quantity stock row only.
- Area assignment reuses or creates matching destination categories/sub-categories, permits a selected destination classification, and rejects case-insensitive same-name duplicates rather than merging.
- Reassignment changes only area/category links. Existing quantities, reservations, branch stock rows, and recorded delivery history remain unchanged.
- Moved Delivery to the first `/purchasing` launcher tile and updated `TECHNICAL.md`, project memory, and the task TODO.

Verification: all 185 tests passed; TypeScript and focused ESLint passed. Browser checks confirmed launcher order, product edit/setup and area-assignment dialogs using mocked inventory responses, plus the authenticated destination-category API and invalid-product response. A production build was not run because the shared Next.js development server is active and uses the same `.next` output.

### user

Add a Catalog button in the Purchasing Page then move all the catalogs there for arganizing purpose only for now

Add Category Button - list card for the Category and Sub Category list

### agent

## Plan: Purchasing Catalog organization (draft)

The existing Category / Sub-category creation dialog is currently in each inventory workspace, and the Commissary catalog import control is also inside the Commissary workspace. I propose adding a Catalog tile to the Purchasing launcher and a full-width Catalog page with a Category entry point that shows category cards and their sub-category lists, grouped or filtered by Stockroom and Commissary. Category creation would move to that page; existing product and stock workflows would remain in their inventory workspaces, with no stock or delivery behavior changed.

One scope detail needs confirmation before finalizing the plan: should the centralized Catalog page include only the existing Stockroom/Commissary category trees, also include the imported Commissary item catalog and its import action, or include a view of all product records for organizing?

### user

Categories and sub-categories only (recommended).

### agent

## Final plan: Purchasing Catalog organization

1. Add a Catalog tile to `/purchasing` after the existing Delivery, Stockroom, and Commissary tiles, preserving the established Delivery-first order.
2. Add a full-width `/purchasing/catalog` page with a Category entry point and category list cards showing each category with its sub-categories. Make the Stockroom/Commissary area clear and provide an area filter if needed to keep both catalogs organized.
3. Move category and sub-category creation from the Stockroom and Commissary inventory workspaces to the Catalog page. Retain the existing category/sub-category form behavior and API, including area assignment and parent-category selection.
4. Keep product lists, product editing, the Commissary imported-item catalog/import action, stock, and delivery workflows in their existing pages. This phase is for organizing category structures only; no product or inventory data changes and no schema migration are expected.
5. Verify the page and launcher in the browser, plus the focused tests, TypeScript, and lint.

Ready for implementation when you send `implement`.

### user

Catalog button: rename it to Categories and refactor the page:

- Use Stockroom and Commissary as tabs.
- Show categories as a vertical list with expandable sub-category sections.
- Put a plus action and icon-only edit action on each category row; the plus adds a sub-category.
- Show each sub-category in the expanded list with an icon-only edit action.

### agent

## Plan refinement: Categories page

Keep the existing `/purchasing/catalog` route, but rename its launcher tile and page heading to “Categories.” Replace the All Areas/cards layout with Stockroom and Commissary tabs and a vertical category accordion. Each category row will expand/collapse its sub-categories, expose a plus action to add a sub-category, and use an icon-only edit action. Expanded sub-category rows will also have icon-only edit actions. Keep a separate Add Category action for creating categories. Since the current category APIs only create records, add authenticated update routes for category and sub-category edits, preserving validation and inventory-area scoping.

This is a separate planned iteration from the pending quantity/location actions; an implementation request for this page will stay scoped to Categories unless you ask to combine them.

Ready for implementation when you send `implement`.

### user

Implement.

### agent

Implemented the Catalog organization update:

- Added the Catalog tile after Delivery, Stockroom, and Commissary, preserving Delivery as the first tile.
- Added the full-width `/purchasing/catalog` page with Stockroom/Commissary filters and category cards listing their sub-categories and active status.
- Moved category and sub-category creation to the Catalog page; removed the duplicate creation dialog from inventory workspaces while preserving product category selectors and workflows.
- Kept the Commissary item-catalog import in the Commissary workspace. No product, stock, or delivery records were changed, and no migration was needed.
- Updated `TECHNICAL.md`, project memory, and the task checklist.

Verification: all 185 tests passed, TypeScript passed, and focused ESLint passed. Browser checks confirmed Catalog navigation, both area filters (2 Stockroom and 13 Commissary categories), and the area-specific sub-category parent choices in the creation dialog. A production build was not run because the shared Next.js development server is active.

### user

Plan.

Edit Product
> include an Available Stock

remove all location filter in Stockroom filters
remove Branch Stock - replace it with Current Stock this is for Stockroom monitoring only (for now)

### agent

## Draft plan: Stockroom stock visibility

The current Branch Stock cell displays available units (`onHand - reserved`), aggregated across locations unless the location filter selects one branch. The Product editor does not currently show stock quantities.

Proposed behavior:

1. Remove the location filter only from Stockroom; keep Commissary location filtering unchanged.
2. Replace the Stockroom table's Branch Stock column with Current Stock, defined as total on-hand quantity summed across all locations. Keep stock-status filtering based on available units across all locations.
3. Add Available Stock to the shared Edit Product dialog as a read-only value, calculated as available units across locations. Keep stock quantities and reservations out of the product-edit mutation; stock changes would need a separate adjustment workflow.

Two details need confirmation before the plan is final: whether Available Stock should be read-only or editable, and whether it should appear in Edit Product in both areas or Stockroom only.

### user

Available Stock should be editable in both areas. For Current Stock, remove it for now.

### agent

Updated plan direction: make Available Stock editable in the shared Edit Product dialog for both Stockroom and Commissary. Omit the Stockroom Current Stock column for now, per the latest clarification.

One inventory detail remains before finalizing: a product can have stock at multiple locations. I recommend a location selector in Edit Product (defaulting to the product's assigned location) so the entered Available Stock sets the selected location's available quantity while preserving its reserved quantity. Please confirm that location-specific behavior.

### user

Available Stock should be editable in both areas. For Current Stock, remove it for now.

### agent

Updated plan direction: Available Stock is editable in the shared Edit Product dialog for both areas. The interpretation of “remove it for now” is to omit the Stockroom stock column; the original request also specifically asked for a Current Stock column, so this needs clarification.

### user

For Stockroom, keep the Current Stock column and calculate it as total on-hand across locations. For Available Stock, set the aggregate quantity across all locations and apply the change to a selected location.

### agent

## Final plan: Stockroom monitoring and editable Available Stock

1. Remove the location filter only from the Stockroom workspace. Keep its category, sub-category, and stock-status filters, and leave Commissary filters unchanged.
2. Keep the Stockroom table's stock column, rename it Current Stock, and show total on-hand summed across all locations. Leave Commissary's existing Branch Stock behavior unchanged.
3. Add an editable Available Stock target to the shared Edit Product dialog in both workspaces. Calculate the current aggregate as available units (`onHand - reserved`) across all locations. Add a stock-location selector, defaulting to the product's assigned location.
4. On save, compute the change from the current aggregate available quantity and apply only that delta to the selected location's on-hand quantity. Preserve reservations and all other location rows; reject adjustments that would reduce the selected location below its reserved quantity. For catalog-only items, keep stock unavailable until the user explicitly sets them up as stock-managed.
5. Extend the existing authenticated product-edit transaction and validation; no schema migration is expected. Add focused tests for aggregate calculations, selected-location increases/decreases, reservation protection, and catalog-only setup. Verify both workspaces, TypeScript, lint, and tests.

Ready for implementation when you send `implement`.

### user

implement

### agent

## Iteration 4 implementation complete

- Added editable aggregate Available Stock and a stock-location selector to the shared product editor. The authenticated edit route applies only the aggregate delta to that location's on-hand balance, preserving reservations and other locations; serializable transactions and explicit validation handle concurrent edits, reserved stock, invalid balances, and location limits.
- Stockroom now omits its location filter and reports Current Stock as total on-hand across locations. Commissary retains its location filter and Branch Stock column. Catalog-only items expose stock fields only after explicit stock-managed setup.
- Updated `TECHNICAL.md` and project memory. No schema migration was needed.
- Verification passed: 192 tests, `npx tsc --noEmit`, and focused ESLint. Browser checks confirmed Stockroom's three filter dropdowns and Current Stock column, Commissary's location filter and Branch Stock column, and catalog-only setup revealing the stock fields. No inventory records were changed during browser checks.

### user

Add an Add button beside every product so the user can update or add a quantity.

### agent

## Plan refinement: quick product quantity action

The existing Edit action sets an aggregate Available Stock target. A separate Add action can either increment on-hand at a selected location or repeat that target-setting behavior. I recommend a quick-add dialog that accepts a positive quantity and location, increments only that location, and preserves reservations and all other locations. For catalog-only products, the action should require the existing explicit stock-managed setup rather than silently creating stock.

Please confirm the quick-add behavior and catalog-only handling before implementation.

### user

Let's apply location to delivery only; remove the location from Stockroom and Commissary.

### agent

Plan refinement: remove the location filter from both Stockroom and Commissary, retaining location selection for Delivery. I need one detail before updating the plan: should product quantity adjustments still use the product's assigned branch internally (without a location control), or should the stock editor retain a location selector? The quick Add action also remains unimplemented pending confirmation of whether it should increment stock or set an aggregate target.

### user

Confirmed: use the product's assigned branch automatically for inventory quantity changes, make Add increment a positive quantity, and show Add for catalog-only products while requiring explicit stock-managed setup.

### agent

## Final plan: location-free inventory pages and quick stock addition

1. Remove location filters from both Stockroom and Commissary. Keep location selection and filtering in Delivery.
2. Keep Stockroom's Current Stock as total on-hand across locations. With no Commissary location filter, show aggregate available stock and label the column accordingly.
3. Keep aggregate Available Stock editing, but apply its delta automatically to the product's assigned branch; remove the quantity-editor location selector. Continue preserving reservations and other locations.
4. Add a button beside every product to add a positive whole-number quantity at the assigned branch. Validate the product and quantity transactionally; catalog-only items must first go through explicit stock-managed setup.
5. Add focused tests and update Purchasing documentation and memory. Verify both inventory pages and Delivery, plus tests, TypeScript, and lint.

Ready for implementation when you send `implement`.

### user

### agent

## Categories implementation complete (Iteration 5)

- Renamed the Purchasing launcher tile and page heading to Categories while keeping `/purchasing/catalog` as the route.
- Reworked the page into Stockroom and Commissary tabs with expandable vertical category rows, per-category add-sub-category actions, and icon-only edit actions for categories and sub-categories. Existing codes, descriptions, and active states remain visible/preserved.
- Added authenticated, area-scoped PATCH routes for category and sub-category updates, with validated names and optional fields and conflict handling for duplicate names.
- Updated `TECHNICAL.md`, project memory, and the Iteration 5 checklist.

Verification: all 195 repository tests passed; `npx tsc --noEmit` and focused ESLint passed. Browser checks covered both area tabs, accordion collapse, category and sub-category edit dialogs, the parent-scoped add-sub-category dialog, and the Categories launcher tile. PATCH requests to nonexistent IDs returned 404 without changing data; no category or sub-category records were saved during browser checks.

### user

### user

Add an option to transfer a category between Stockroom and Commissary.

### agent

## Clarification needed: transfer scope

Category and sub-category records are area-scoped, and products reference them. Moving only the category tree while leaving assigned products in the source area would create inconsistent classification. What should the transfer move?

### user

### user

Transfer the category, all sub-categories, and assigned products. Preserve stock and delivery history. Reject destination name conflicts rather than merging.

### agent

## Plan: transfer a category between inventory areas

1. Add a clearly labeled action to each category row that names its destination area, with a confirmation dialog explaining that the category tree and all assigned products will move together.
2. Add an authenticated transfer endpoint that verifies the source area and atomically updates the category, its sub-categories, and every assigned product to the destination area.
3. Before updating, reject a same-named destination category and any same-named products already in the destination area; return a conflict response without partial changes. Do not merge records.
4. Update only the inventory-area ownership fields. Keep stock rows, branch assignments, and delivery-history snapshots unchanged.
5. Add focused validation/transfer tests, update `TECHNICAL.md` and project memory, then verify both transfer directions, conflict handling, and unchanged stock/history behavior.

No schema migration is expected. The existing per-product area assignment remains unchanged.

Ready for the `todo` and `implement` steps.

### user

### user

implement

### agent

## Category transfer implementation complete (Iteration 6)

- Added a labeled transfer control to each category row and a confirmation dialog that identifies the destination area and explains the affected category tree and products.
- Added authenticated `POST /api/purchasing/categories/[id]/transfer`. A serializable transaction moves the category, all sub-categories, and assigned products together. It rejects destination category/product name conflicts and duplicate names within the transferred products instead of merging.
- The transaction changes only inventory-area ownership fields; stock records, branch assignments, and delivery-history snapshots remain untouched. No schema migration was needed.
- Updated `TECHNICAL.md`, project memory, and the Iteration 6 checklist.

Verification: all 197 tests passed; TypeScript and focused ESLint passed. Browser checks exercised the confirmation and conflict flows in both directions; the existing duplicate “Beverages” categories were rejected with clear 409 errors and remained in their original areas. No successful transfer was run against shared inventory data.

### user

plan allow deletion of category

### user

assign a unique number for the category

### agent

## Plan: category deletion and unique category numbers

The category already has an internal integer ID and an optional editable code. Products restrict category deletion, and delivery items restrict product deletion. The safe default is to add a Delete action with confirmation, allow deletion only when no products are assigned, and let the database remove the now-empty sub-category tree. If products are assigned, return a clear conflict and preserve their stock and delivery history.

For numbering, add a separate, automatically assigned category number, globally unique across Stockroom and Commissary. Display it beside the category name, backfill existing categories, keep the current optional Code field separate, and preserve the number when transferring a category.

Implementation would add the delete API and UI, category-number schema/migration and safe assignment, focused deletion/numbering tests, and update `TECHNICAL.md` and project memory. No product, stock, or delivery-history data should be deleted as a side effect.

Before finalizing this plan, confirm whether deletion should be limited to categories with no products, or should also delete assigned products (which would remove their stock and cannot delete products referenced by delivery history). Also confirm whether a separate globally unique generated number is preferred over exposing the existing ID or making Code a numeric unique field.

### user

Deletion: only when no products are assigned; numbering: auto-generate a separate global number.

### agent

## Final plan: safe category deletion and global category numbers

1. Add a Delete action to each category row with an explicit confirmation. Delete only when no products are assigned; empty sub-categories are removed with the category. If products exist, reject with a clear message so stock and delivery history remain untouched.
2. Add an authenticated, area-scoped `DELETE /api/purchasing/categories/[id]` endpoint. Perform the product check and delete atomically, handle missing categories and concurrent changes, and return a conflict rather than partially deleting.
3. Add a separate, automatically assigned category number with a global uniqueness constraint across Stockroom and Commissary. Backfill existing categories, show the number beside the category name, leave the existing optional Code field unchanged, and preserve the number across edits and area transfers.
4. Add focused tests for the empty-category delete path, product-bearing category rejection, number assignment/backfill/uniqueness, and transfer stability. Update `TECHNICAL.md` and project memory; verify UI/API behavior, tests, TypeScript, and focused lint.

No product or stock deletion is in scope. No TODO checklist or implementation has been started; ready for `todo` or `implement`.

### user

whats with the number sign?

### agent

The `#` is conventional shorthand for a number, such as `#12`; it is only a display prefix and is not part of the stored category number.

### user

i have Bakery & Desserts and Beverages both in Stockroom and Commissary

### agent

Stockroom and Commissary can keep categories with the same name as separate records. The migration assigns each record its own globally unique category number, and transferring one into an area that already has that name remains blocked under the existing conflict rule.

### user

implement

### agent

## Category deletion and numbering implemented (Iteration 7)

- Added a globally unique, database-generated `categoryNumber`, with a migration that backfills existing categories and a unique index. Same-named categories in Stockroom and Commissary remain separate records with distinct numbers; transfers preserve the number.
- Displayed the number in the Categories list and added an accessible delete confirmation with the assigned-product count.
- Added authenticated, area-scoped `DELETE /api/purchasing/categories/[id]?inventoryArea=...`. A serializable transaction rejects categories with products and deletes empty categories with their sub-categories. Product, stock, and delivery-history records are not deleted.
- Updated `TECHNICAL.md`, project memory, and the Iteration 7 checklist.

Verification: all 198 tests passed; TypeScript, focused ESLint, Prisma validation, and migration DDL checks passed. Prisma Client artifacts were regenerated in an isolated output while preserving the engine binary used by the running app. No existing categories or inventory records were deleted, and the migration has not been applied to the configured database; database-backed browser/API smoke tests remain pending.

### user

apply the migration

### agent

`prisma migrate status` reports two pending migrations. The requested category-number migration is `20261118164500_add_purchasing_category_number`; the older `20261118142000_add_commissary_catalog_only_products` also adds `catalogOnly` and makes product unit/branch nullable. Standard `prisma migrate deploy` applies both pending migrations. No migration has been applied yet; waiting for confirmation to apply both.

### user

apply-both

### agent

## Purchasing migrations applied

- Applied `20261118142000_add_commissary_catalog_only_products` and `20261118164500_add_purchasing_category_number` after user confirmation.
- Verified `npx prisma migrate status` reports that the database schema is up to date.
- The shared browser currently returns a Chrome error and `localhost:3000` is unreachable, so UI/API smoke tests are still pending. No existing category or inventory records were deleted.

### user

Login error reported: Prisma Client could not locate the Query Engine for runtime windows.

### agent

## Prisma Client engine path restored

- The isolated generation attempt had left generated runtime files pointing to the temporary `client-check-20261118` output. This caused the login Prisma initialization error.
- Regenerated Prisma Client directly from `prisma/schema.prisma` into the configured `prisma/generated/client` path, confirmed the temporary path is absent, and restarted the Next dev server.
- A read-only Prisma query succeeded; `/login` returned HTTP 200 and a nonexistent-account login probe returned the expected HTTP 401 instead of 500. No valid user credentials were used.
- The Categories page/API still needs an authenticated smoke test; no category or inventory records were deleted.

### user

The Categories page showed `Failed to execute 'json' on 'Response': Unexpected end of JSON input`. I confirmed applying the pending category-number migration to the app database configured in `.env.local`.

### agent

## Categories API issue resolved

- The app was using `.env.local`, which points to a different database than the Prisma CLI's default `.env`. Applied the only pending migration, `20261118164500_add_purchasing_category_number`, to the app database after confirmation; `prisma migrate status` now reports the schema is up to date.
- The category GET route now logs server failures and returns a JSON 500 response. The client reports a meaningful status or invalid-response error rather than surfacing a JSON parsing exception.
- Authenticated `GET /api/purchasing/categories` returned HTTP 200. The Categories page loaded Stockroom and Commissary categories; duplicate names such as Bakery & Desserts and Beverages have distinct category numbers across the two areas.
- No categories or inventory records were changed or deleted. `npm test` passed (198 tests), focused ESLint passed, and `npx tsc --noEmit` passed.

### user

Plan: Rename Branch Stock to Current Stock in the Commissary page.

### agent

## Plan: Commissary stock column label

- Change only the Commissary inventory table's column heading from “Branch Stock” to “Current Stock”; Stockroom already uses that heading.
- Preserve the Commissary quantity calculation, branch/location filter, stock-status behavior, and all inventory/API data. This is a label-only change.
- Verify the label on both Stockroom and Commissary pages and run focused lint and TypeScript checks.

### user

Plan: In Categories, add a delete button to the sub-category.

### agent

## Proposed plan: Safe sub-category deletion

- Add an icon-only Delete action beside each sub-category's existing Edit action, with an accessible label and tooltip.
- Follow the existing category deletion pattern: confirm the sub-category and parent category, show the assigned-product count, disable deletion when products are assigned, and refresh the category list after success.
- Add an authenticated, area-scoped `DELETE /api/purchasing/subcategories/[id]` endpoint. In a transaction, verify the sub-category and its product count; reject non-empty sub-categories with a conflict. Preserve products, stock, and delivery history.
- Add focused tests for empty and non-empty sub-categories and verify deletion behavior without changing existing inventory data.
- Open decision: should deletion be limited to sub-categories with zero assigned products? This follows the current category deletion safeguard and the database's restrictive product relation.

### user

Confirmed: sub-category deletion should be limited to sub-categories with zero assigned products. Also remove the # sign in Categories.

### agent

## Final plan: Categories sub-category deletion and number display

- Add an icon-only Delete action beside each sub-category's existing Edit action, with an accessible label identifying both the sub-category and its parent category.
- Extend category loading to include each sub-category's assigned-product count. The confirmation dialog will identify the sub-category and parent, display the count, and disable deletion when products are assigned.
- Add an authenticated, area-scoped `DELETE /api/purchasing/subcategories/[id]` endpoint. In a serializable transaction, verify the sub-category and reject non-empty records with a conflict. Preserve products, stock, and delivery history.
- Remove the `#` prefix from category numbers throughout the Categories UI, including category rows, delete accessibility labels/confirmation, and success notices. Keep category numbers and their stored values unchanged.
- Add focused empty/non-empty deletion tests; verify the UI, accessible labels, and area scoping without changing existing inventory records.

### user

Implement the Categories changes. In Stockroom, replace Action column words with icons and add a delete button.

### agent

## Implementation scope: Categories and Stockroom actions

- Implement the confirmed Categories plan: allow deleting only empty sub-categories, expose the assigned-product count, use an area-scoped transactional DELETE endpoint, preserve products/stock/history, and remove `#` prefixes from category-number UI text.
- In Stockroom only, replace Edit, Move, and Deliver text actions with icon buttons that retain accessible names and tooltips; add an icon Delete action. Leave Commissary actions unchanged.
- Add an authenticated, Stockroom-scoped product delete endpoint and confirmation flow. Proposed safety rule: permit deletion only when on-hand and reserved quantities are zero and the product has no delivery history; otherwise block and explain how to handle it.
- Before implementing product deletion, confirm whether that safe eligibility rule is acceptable.

### user

Confirmed: allow product deletion only when on-hand and reserved stock are zero and the product has no delivery history.

### agent

## Iteration 9 implementation complete

- Added area-scoped, transactional sub-category deletion; the Categories UI displays product counts, confirms the parent/sub-category, and disables deletion for non-empty sub-categories. The API independently rejects non-empty sub-categories.
- Removed the `#` prefix from category-number displays and related deletion messages without changing stored numbers.
- Replaced Stockroom Edit, Move, and Deliver labels with accessible icon actions and added a confirmed Delete action. Product deletion is restricted to Stockroom items with zero on-hand/reserved stock and no delivery history.
- Added eligibility helper tests and updated `TECHNICAL.md` and project memory.
- Verification: all 199 tests passed; TypeScript and focused ESLint passed. Browser checks confirmed Stockroom icon actions have product-specific accessible names, category numbers have no prefix, and sub-category deletion is disabled when the sub-category has an assigned product. No existing records were deleted.
- The previously planned Commissary “Branch Stock” heading rename was not part of this implementation and remains unimplemented.

### user

Apply the action button changes to Commissary as well.

### agent

Clarification needed before implementation: should Commissary also get a Delete action? The existing delete endpoint and safety rule are Stockroom-only.

- Option A: Use icons for Edit, Move, and Deliver in Commissary, and keep Delete Stockroom-only.
- Option B: Apply the full action column, including Delete, to Commissary too, with deletion allowed only when all on-hand/reserved stock is zero and there is no delivery history.

### user

Include Delete in Commissary with the same zero-stock and no-delivery-history safeguards.

### agent

## Commissary action buttons extended

- Applied the accessible icon-only Edit, Move, Deliver, and Delete actions to Commissary product rows as well as Stockroom rows. The Move action identifies the correct destination.
- Extended the authenticated product DELETE API to validate and scope the request to either `STOCKROOM` or `COMMISSARY`; both areas use the same zero on-hand/reserved and no-delivery-history eligibility checks inside a serializable transaction.
- Updated `TECHNICAL.md` and project memory. TypeScript, focused ESLint, `git diff --check`, and all 199 tests passed. No inventory records were deleted.
- The planned Commissary “Branch Stock” heading rename remains separate and unimplemented.

### user

Delete the Catalog button and its associated data.

### agent

Clarification needed before removing data: do you mean the Commissary **Import Catalog** button? It imports the workbook catalog into Commissary.

- Option A: Remove the import control/feature only; preserve existing imported products and categories.
- Option B: Remove the import feature and imported catalog-only products; keep categories/sub-categories, and preserve any records with stock or delivery history.
- Option C: Do the same as B and also remove empty categories/sub-categories associated with the import.

### user

Selected: remove the import feature and imported catalog-only products, plus empty associated categories/sub-categories. Preserve products with stock or delivery history.

### agent

Scope is clear. I will remove the Commissary import control and feature, delete only eligible imported catalog products, and remove only now-empty associated categories/sub-categories. To proceed under this task's workflow, please confirm by choosing Implement.

### user

Implement confirmed.

### user

### agent

## Commissary catalog import removed

- Removed the Commissary Import Catalog button, import preview UI, API route, import helper, bundled workbook dataset, and its tests.
- Ran a dry-run and applied the guarded cleanup against the app database. It found zero matching catalog-only products, zero removable sub-categories/categories; a follow-up check found no Commissary catalog-only products and no Commissary categories. No database rows were deleted.
- Updated `TECHNICAL.md` and project memory. TypeScript, focused ESLint, all 196 remaining tests, and stale-reference search passed.

### user

### agent

## Iteration 12 implemented

- Added an **All** tab to Categories that groups Stockroom and Commissary categories in one card with area-specific Add Category actions; both existing area tabs and their actions remain.
- Removed category numbers from the Categories UI, including the category-delete confirmation, without changing stored numbers or API behavior.
- Restricted new/edit assigned-location choices to Stockroom and Commissary. Unchanged legacy assignments remain selectable for edits; delivery and stock-adjustment locations continue to use existing branches.
- Updated focused assigned-location tests, `TECHNICAL.md`, and project memory.
- TypeScript, focused ESLint, and all 197 tests passed. Source whitespace search and targeted `git diff --check -- TECHNICAL.md .agentkanban/memory.md` passed. Full `git diff --check` reports trailing whitespace in modified generated Prisma client declarations, outside this iteration. Browser access to Categories redirected to Login, so authenticated UI behavior could not be visually verified.

### user

plan

Always keep Categories collapsed when the user opens the Categories page.

### agent

## Plan: start Categories collapsed

- Replace the current `null` expansion state and default-open fallback with an initially empty expanded-category set. This keeps every category collapsed after the page loads while preserving the existing expand/collapse controls.
- When switching between All, Stockroom, and Commissary, reset to an empty expanded set so changing tabs cannot restore the current default-open behavior.
- Keep the intentional behavior that expands a parent after adding one of its sub-categories, so the newly created item remains visible.
- Verify initial collapsed state in All and each area tab, manual expand/collapse, and the add-sub-category flow; run TypeScript, focused lint, and the repository tests. No existing component-specific test covers this state, so use browser verification if authenticated access is available.

### user

Refinement plan:

- In the Stockroom product cell, move the stock-update control to the left of the product name and change it to a circular, icon-only plus button. Keep it keyboard accessible and give it a product-specific accessible name.
- In both Stockroom and Commissary Action columns, remove the Move-to-other-area and Deliver product buttons. Keep Edit and Delete; leave the underlying APIs and the separate Delivery page/workflow unchanged.
- Remove the **Pending Deliveries** summary card from both pages and lay out the remaining summary cards accordingly. The separate Recent Deliveries section is already hidden on these two pages; this does not change Delivery page behavior.

This is a UI-only refinement; no data or schema changes are planned. When you want these changes implemented, say **implement**.

### user

### agent

## Refinement plan

The shared `PurchasingWorkspace` renders both Stockroom and Commissary. The plan is to adjust the existing Stockroom-only stock action in the Product cell to appear before the product name as a circular icon-only plus button, preserving its add/set dialog and assigned-location behavior. The action will have a product-specific accessible label, visible keyboard focus, and a tooltip.

Remove the Move and Deliver row actions in both inventory areas while retaining Edit and Delete. This affects only row controls: keep the separate Delivery page/link and all product, move, and delivery API behavior intact.

Remove the Pending Deliveries KPI from Stockroom and Commissary and adapt the summary-card grid to the remaining cards. The Recent Deliveries section is already gated off on both pages, so it remains unchanged elsewhere.

No schema, data, or backend changes are needed. Validate the Stockroom and Commissary product rows and remaining summary cards, then run focused ESLint, TypeScript, and the repository test suite.

### user

Additional plan:

- Widen the Delivery pop-up.
- Default Scheduled Date to the current date when the pop-up opens.
- Limit Delivery Method to In-House Driver (Van), In-House Driver (Motorcycle), and In-House Driver (Car).
- Rename Courier / Driver Details to Driver Name.
- Remove Delivery Status for now.
- Refactor adding items: + Add Item opens a pop-up with a Stockroom/Commissary selector; choosing an area activates a filtered item selector and Add button. Added items appear in the list card below; repeat the flow for each item.
- Keep Save at the bottom.

### agent

## Delivery dialog refinement plan

1. Widen the New Delivery dialog (retain viewport-height scrolling) so delivery details and the item list have room. Keep the primary Save Delivery action in the dialog footer at the bottom.
2. Set Scheduled Date to the user's current local date whenever New Delivery opens. Keep the field editable and avoid UTC date shifts.
3. Offer exactly **In-House Driver (Van)**, **In-House Driver (Motorcycle)**, and **In-House Driver (Car)** for new deliveries. The current database enum has only a generic in-house fleet value, so add distinct enum values and a migration to persist the selected vehicle. Retain the old enum values for existing delivery records, but restrict new-delivery API requests to the three requested methods and display readable labels in history.
4. Rename the optional Courier / Driver Details field to Driver Name while continuing to store it in the existing `courierDetails` field; no column rename is needed.
5. Remove Delivery Status from the New Delivery form and omit it from the create request so the API's default `PENDING` applies. Keep status controls for existing deliveries in the history table.
6. Replace inline item-row creation with an **Add Item** picker dialog. First select Stockroom or Commissary; only then enable item filters and selection. Filter eligible products by the chosen area and provide search/category/sub-category filters, source branch, quantity, and available-stock feedback. Add the selected line to the delivery list card, close/reset the picker, and let the user reopen it for the next item. Prevent duplicate product/source lines to match existing API validation; allow removing an item from the list before saving.
7. Preserve the existing delivery API's branch-stock reservation and validation behavior. Update creation validation for the new methods and test area filtering, item addition, default date/status, and method persistence. Run focused lint, TypeScript, and the repository test suite.

### user

implement

### agent

## Iteration 14 implemented

- Updated the Stockroom product cell with a keyboard-accessible circular plus button before the product name. Stockroom and Commissary Action columns now retain only Edit and Delete; the Pending Deliveries KPI is removed from both pages.
- Widened the Delivery creation dialog, defaulted Scheduled Date to the local current date whenever it opens, renamed the driver field, and limited new deliveries to the three requested in-house vehicle methods. The form no longer asks for status; new records default to Pending while history status controls remain.
- Replaced inline item entry with a repeatable area-first item picker with search, category/sub-category filters, source-location stock feedback, quantity validation, duplicate prevention, and removable delivery item cards. Save remains in the sticky bottom footer.
- Added an additive delivery-method enum migration and create-API validation while retaining legacy enum values for existing deliveries. The migration file is present but was not applied to a database.
- Updated [TECHNICAL.md](../../TECHNICAL.md), [memory.md](../memory.md), and the Iteration 14 checklist in [todo_20261118_131931_purchasing-module.md](./todo_20261118_131931_purchasing-module.md).

### Verification

- `npm test`: 199 passed.
- `npx tsc --noEmit`, focused ESLint, and `npx prisma validate` passed.
- `npx prisma generate` was attempted but could not replace the locked Windows query-engine DLL while Next.js processes were active. The generated runtime files and declarations include the new enum values, and TypeScript passes. Active processes were left untouched.
- Authenticated browser verification was unavailable because the session had expired.

### user

Plan refinement:

Destination Branch options:
- Arya 1
- Arya 2
- Greenhills
- Shangri-La
- Magnolia
- Yasuo

For Add Delivery Item, remove Source Location. Use a Source Selector, then go directly to Item selection, which loads the items, with Quantity beside it. Add Search item, Category, and Sub-category as filters for the item selector. Show Description, Available, and Quantity headers on the delivery item list, plus a Total Items footer.

Clarifications: Source Selector chooses Stockroom or Commissary only; derive the hidden source location from that area. The footer should show both item-line count and total quantity.

### agent

## Refinement plan: Delivery destinations and item list

### Destination Branch

- Restrict the New Delivery destination selector to exactly Arya 1, Arya 2, Greenhills, Shangri-La, Magnolia, and Yasuo.
- Enforce the same allowlist in the create API, in addition to the existing active-branch validation. Do not change existing delivery records or other branch selectors. If a listed destination is not configured as an active branch, return an explicit validation error rather than silently accepting it or creating branch data.

### Add Delivery Item

- Replace the current Source Inventory Area and per-item Source Location controls with a **Source Selector** that chooses Stockroom or Commissary only. Derive the underlying stock branch from the selected area (`Stockroom` or `Commissary`) and keep that value in each delivery line/API payload.
- After selecting the source area, load eligible items and move directly to the **Item** selector. Include only products in that area with positive available stock at its derived location; retain server-side validation and transactional stock reservation/deduction.
- Present Search item, Category, and Sub-category as a toolbar used only to filter the Item selector. If a filter makes the current selection ineligible, clear that selection. Place Quantity beside the Item selector.
- Render the delivery lines as a table/list with **Description**, **Available**, and **Quantity** headers. Show available quantity at the derived source location, retain quantity editing and item removal, and validate quantities against available stock.
- Add a footer showing both **Total Items** (selected product-line count) and **Total Quantity** (sum of line quantities). Keep Save Delivery in the bottom dialog footer.

No schema change is planned. Add focused tests for destination allowlist validation, area-to-source-location resolution, item filtering/availability, and both totals; run TypeScript, focused lint, and the repository tests.

### user

implement

### agent

## Iteration 15 implemented

- Restricted the New Delivery destination selector and create API to Arya 1, Arya 2, Greenhills, Shangri-La, Magnolia, and Yasuo. The API also retains its active-branch check; inactive listed destinations are shown disabled.
- Reworked Add Delivery Item to select Stockroom or Commissary only. The source stock location is derived as `Stockroom` or `Commissary`; the API rejects source-location mismatches and continues to validate availability transactionally.
- Added stock-availability filtering, auto-focused Item selection, and a Search/Category/Sub-category filter toolbar. Quantity is beside Item, and the separate Source Location control is removed.
- Replaced delivery item cards with a Description/Available/Quantity table, retained editable quantities and removal, capped quantities at available stock, and added Total Items (line count) and Total Quantity totals.
- Added destination, source mapping, stock filtering, and totals tests. Updated [TECHNICAL.md](../../TECHNICAL.md) and [memory.md](../memory.md); completed Iteration 15 in [todo_20261118_131931_purchasing-module.md](./todo_20261118_131931_purchasing-module.md).

### Verification

- `npm test`: 202 passed.
- `npx tsc --noEmit`, focused ESLint, `npx prisma validate`, and documentation whitespace check passed.
- Browser verification was unavailable; the shared browser page remains at the expired-session login screen.
- No schema migration was required or applied.

### user

plan
refinement
Delivery
saving delivery not saving

### agent

## Plan: Diagnose and fix Delivery save failures

1. Reproduce the save with valid required fields and at least one item, then inspect the `POST /api/purchasing/deliveries` status/body and server log. First distinguish a disabled Save button or browser-required-field validation from a failed API request. The shared browser is currently at the expired-session login page, so authenticated reproduction may require signing in again.
2. Verify the app's active database target and migration status before changing data. A likely cause is the earlier `20261119110805_add_delivery_vehicle_methods` migration: the form posts `IN_HOUSE_DRIVER_VAN` by default, while the previous implementation recorded that migration as not applied. Compare migration status and the database enum values using the runtime `DATABASE_URL` (Next loads `.env.local`; Prisma CLI may otherwise use `.env`). Do not apply a migration until the target is confirmed.
3. If the confirmed app database is missing the vehicle enum values, apply only that additive migration with approval, then verify the migration status and retry delivery creation. If it is already applied, use the captured API response to address the actual failing validation or transaction rather than changing the schema speculatively.
4. Verify the request satisfies all current rules: approved and active destination, allowed vehicle method, valid source-area/source-location mapping, positive available stock at the derived location, and quantity within availability. Preserve the transaction that creates the delivery and reserves source stock atomically.
5. Improve save feedback with a pending state that disables repeated submissions, keep the API's explicit validation message visible, and confirm success only after the POST succeeds and the refreshed delivery list includes the new record.
6. Add focused regression coverage for the confirmed failure cause and the successful save contract. Run the Purchasing tests, TypeScript, focused lint, and verify in the browser when authentication is available.

The pending vehicle-method migration is the leading hypothesis, not a confirmed diagnosis. This is a plan only; no code, migration, or database changes have been made.

### user

implement

### agent

## Iteration 16 implemented: Delivery save

- Confirmed `20261119110805_add_delivery_vehicle_methods` was pending on the `.env.local` app database. The base `.env` points elsewhere, so the migration command was explicitly run with the app's `.env.local` target. Applied only this migration; Prisma now reports the database up to date, and a read-only PostgreSQL enum query confirmed Van, Motorcycle, and Car values are present.
- Added a saving state to the Delivery form: the button displays “Saving...”, duplicate POSTs are locked out, and Close, Cancel, and Add Item are disabled during the request. Existing API errors continue to be shown.
- Added assertions for all three supported vehicle methods and updated [TECHNICAL.md](../../TECHNICAL.md) and [memory.md](../memory.md).

### Verification

- Focused Delivery tests passed (7), TypeScript passed, and ESLint passed for the changed Delivery files.
- Authenticated browser save verification could not be completed because the shared browser is at the expired-session login page.
- No other pending migrations or database records were changed.

### user

plan
refinement
set all Destination Branch * as active no need to link to the actual employer

Driver Name (drop down selector) base on the users assignment
- when no driver is set yet, show no driver assigned yet
- add a plus button to the right of the selector
- open a selector based on the 201 File, filtered to employees with the Driver job role
- let the user assign a selected driver so it appears in the dropdown selector

### agent

## Plan: Destination and assigned-driver selection

1. Keep the existing six approved delivery destinations, but treat every listed destination as selectable in the UI. Remove the UI dependency on the active-branch list and remove the API lookup that rejects a destination without an active `EmployeeCategory` branch. Retain the six-name allowlist so this change does not permit arbitrary destinations; destination values remain plain delivery text and do not link to employers.
2. Replace the free-text Driver Name field with a dropdown of drivers assigned to the signed-in user. Show `No driver assigned yet` when that user's assignment list is empty.
3. Add a plus button beside the dropdown. It opens an accessible employee selector sourced from 201 File data, filtered to employees whose position is Driver. Selecting a candidate assigns them to the user's driver list and selects them for the current delivery.
4. The current schema has no user-to-driver assignment relation; `employee.position` contains the job role and `PurchasingDelivery.courierDetails` is plain text. If assignments are user-specific, add a unique user/employee assignment relation and authenticated Purchasing APIs that validate Driver role and assignment ownership. Preserve `courierDetails` for existing delivery history; store the selected employee identity with new deliveries so the server can validate it and the UI can still show the driver's name.
5. Confirm whether the assignment list should be per signed-in user or shared globally, and whether candidates must be active employees. Recommended defaults: per-user assignments and active 201 File employees with the Driver position. No changes have been made for this refinement.

### user

Driver assignment scope: delivery_only
Driver eligibility: active_only

### agent

## Refined plan: Delivery-only driver assignment

1. Keep all six approved Destination Branch options selectable regardless of active `EmployeeCategory` branch records. Remove the active-branch lookup from delivery creation, but retain the destination allowlist and all stock/source validation. Destination remains plain text and is not linked to an employer.
2. Replace Driver Name with a dropdown scoped to the current delivery form. Initially show `No driver assigned yet`. The plus button opens an accessible picker of active 201 File employees whose position is Driver. Adding one makes that employee an option in this delivery's dropdown; the user selects the driver for the delivery.
3. Keep these temporary driver options only in the open delivery workflow; do not persist a reusable assignment list per user. Add a minimal, Purchasing-authorized API for listing eligible drivers, and validate the chosen employee ID and active Driver position again when creating the delivery. Save the selected employee's name in the existing `courierDetails` history snapshot, avoiding a schema migration and preserving existing records. No selection remains allowed and stores `null`.
4. Add focused tests for destination creation without an active branch record, active Driver filtering, and create-request driver validation. Update Purchasing docs/memory and run the test suite, type-check, lint, and Prisma validation; verify the destination and driver picker in the browser when authentication is available.

The user confirmed delivery-only driver options and active employees. No code, TODO, schema, or database changes have been made for this refinement.

### user

additional plan
Driver Name Selector will be based on Delivery Method:
- If Motorcycle, allow manual assignment by letting the user type the driver name instead of using the selector.

### agent

## Plan addition: method-specific Driver Name input

- For `IN_HOUSE_DRIVER_MOTORCYCLE`, show an optional free-text Driver Name field and accept the typed name as the delivery's `courierDetails` snapshot; do not require a 201 File driver selection.
- For Van and Car, retain the delivery-only dropdown and plus-button picker of active 201 File employees with the Driver position. Keep the `No driver assigned yet` state when no candidate has been added/selected.
- Switching Delivery Method changes the input mode and clears incompatible driver input so a stale employee ID or manual name is not submitted under the wrong method.
- Validate the payload by method in the create API: Motorcycle accepts manual text; Van/Car resolve an optional selected employee ID only if the employee is active and has the Driver position. Preserve existing `courierDetails` history and avoid a schema migration.
- Add focused coverage for Motorcycle manual names and Van/Car employee validation; update the implementation checklist only when the user asks to implement.

No code or database changes have been made for this plan addition.

### user

implement
tried adding a delivery still not saving please look into it too

### agent

## Iteration 17 implemented: Delivery save and driver selection

- Found a concrete save blocker in the `.env.local` database: the approved `Shangri-La` destination has no matching `EmployeeCategory` branch row. The old UI disabled it, and the create API rejected destinations without an active branch record. All six allowlisted destinations are now selectable, and the API keeps the allowlist check while removing the active-branch requirement.
- API validation errors were rendered behind the open modal's backdrop, making failed saves appear to do nothing. Errors now display inside the dialog.
- Driver Name is method-specific. Motorcycle accepts a manually entered name; Van and Car use a plus-button selector populated with active 201 File employees whose position is Driver. Added Purchasing-authorized `GET /api/purchasing/drivers`, revalidated selected employees in the create transaction, and store the selected name in the existing `courierDetails` snapshot. Driver choices are temporary to the current delivery; no schema migration was needed.
- Updated [TECHNICAL.md](../../TECHNICAL.md) and [memory.md](../memory.md).

### Verification

- `npm test`: 204 passed.
- `npx tsc --noEmit`, focused ESLint, and `npx prisma validate` passed.
- Browser create verification remains unavailable because the shared session is at the expired-session login page. The API now returns its specific validation error in the visible dialog if another requirement is unmet.

### user

plan
refinement
remove the EMP000 number in the selection
remove it to the available list when already added
when assigned keep it as the Driver Name selection

### agent

## Plan addition: keep the current delivery driver list clean

- Remove employee codes such as `EMP000...` from the driver picker and Driver Name dropdown; return/display only the employee ID needed for API validation and the employee name.
- Filter drivers already added to this delivery out of the picker's available candidates so they cannot be added twice.
- When a driver is added, keep it selected in Driver Name after the picker closes. Reopening the picker or selecting another dropdown option must not clear the current selection; assigning another driver selects that newly assigned driver.
- Add focused coverage for hiding employee codes from the picker data and excluding already-assigned driver IDs from available candidates. No implementation changes have been made for this refinement.

### user

Delivery Page

Delivery List Card
add an action column - view and edit button
Delivery Column

## New Delivery
add an automated Delivery number format (currentdate-00) 111926-00 where 00 is incremental based on the delivery number, starting at 01 and so on

New Delivery UI
Driver Name not aligned with the Scheduled Date rows

### agent

## Plan: Delivery list actions, numbering, and form alignment

1. Add an accessible Actions column to the Delivery list with View and Edit actions. View shows the full saved delivery details, including method, driver, dates, status, notes, and item/source quantities.
2. Add a generated delivery number in `MMDDYY-01` format. Generate it server-side from a per-day counter in a transaction with a unique database constraint so concurrent saves cannot duplicate numbers. Display it in the Delivery column. For a consistent list, the recommended approach is to backfill existing records using their creation dates and ID order, then initialize the counters from those numbers.
3. Add an Edit dialog for delivery details. Recommended safe default: allow editing only while status is Pending, keeping other statuses view-only because status changes already move stock. Pending edits should update the delivery and adjust reservations atomically after revalidating stock.
4. Align Driver Name and Scheduled Date in the same grid row with matching control heights; keep the plus-button selector aligned for Van/Car and the manual Motorcycle input aligned with the date field.
5. Add focused tests for date/sequence generation, concurrent unique numbering, pending-edit reservation adjustments, and the method-specific driver controls; update Purchasing documentation and memory.

Please confirm whether the number date should use the creation date or scheduled date, whether existing deliveries should be backfilled, and whether editing should be Pending-only or allowed for every status. Recommended defaults are creation date, backfill existing rows, and Pending-only editing. No implementation changes have been made for this plan.

### user

creation_date; backfill; pending_only.

### agent

Confirmed decisions:
- Delivery numbers use the creation date (`MMDDYY`) with a daily sequence starting at `01`.
- Existing deliveries will be backfilled by creation date and ID order.
- Only Pending deliveries will be editable; other statuses will remain view-only.

Implementation has not started. The next Agent Kanban command for this task is `implement`.

### user

plan

### agent

## Refined plan: Delivery numbering and actions

The current list displays the database `#id`, and `PurchasingDelivery` has no delivery-number field. The New Delivery form already captures destination, method, driver, scheduled date, notes, and line items; the current Driver Name field uses a different wrapper and margins from Scheduled Date, which explains the alignment issue.

1. **Delivery numbers:** Add a unique `deliveryNumber` field and a per-calendar-day counter. Generate numbers on the server in `MMDDYY-01` format when a delivery is saved; the sequence is scoped to the creation date, increments from `01`, and expands beyond two digits if a day exceeds 99 deliveries. Use a transaction and database uniqueness to prevent concurrent duplicates. Backfill existing deliveries by creation date, ordering same-day rows by `createdAt` and then `id`, and initialize each day's counter to its latest sequence. Show the generated number in the Delivery column and delivery details.
2. **Date/time rule:** Use the confirmed `Asia/Manila` timezone for both new numbers and backfill so servers in different timezones cannot assign inconsistent dates. The number date is the creation date, not the scheduled date.
3. **View and Edit actions:** Add an Actions column with accessible View and Edit controls. View is available for every status. Edit is available only for Pending deliveries; preserve the existing status selector and status-transition API. Edit includes destination, delivery method/driver, scheduled date, notes, and items/quantities.
4. **Safe Pending edits:** Add a separate delivery-details update operation while retaining the current status-only `PATCH` behavior. In one serializable transaction, revalidate destination, method-specific driver, product/source area, and quantities, then update delivery details and reservations together. When checking stock for an unchanged or reduced line, account for that delivery's existing reservation; reject insufficient stock without changing either the delivery or stock.
5. **Driver picker carry-over:** Alongside the list work, finish the earlier pending refinement: omit employee codes from candidate data and UI, exclude already-assigned drivers from the picker, and keep the newly assigned name selected in the form.
6. **Form alignment and verification:** Place Driver Name and Scheduled Date in equal grid cells with matching label/control spacing; align the plus button to the selector. Add focused helper/API tests for number formatting, per-day sequencing and backfill, pending edit stock effects, and driver-picker filtering. Update `TECHNICAL.md` and project memory.

Decisions confirmed: creation-date numbering, `Asia/Manila`, historical backfill, Pending-only editing, and allowing Edit to change all delivery details including items and quantities. No implementation or TODO changes have been made.

### user

Asia/Manila; all_details.

### agent

The plan is complete with the confirmed timezone and edit scope. The next Agent Kanban phase is `todo`; use `implement` if you want to proceed directly to implementation.

### user

implement

implement

### agent

## Iteration 18 implemented: Delivery numbering and actions

- Added Asia/Manila creation-date delivery numbers (`MMDDYY-01`), a transactional per-day counter with unique-number retry handling, and a migration that backfills existing deliveries by creation time and ID.
- Added View for all deliveries and Pending-only Edit for all delivery details. The edit API revalidates the payload and reconciles stock reservations atomically; status updates remain on the existing endpoint.
- Removed employee codes from driver options, filtered previously assigned drivers from the picker, preserved saved driver names during edits, and aligned Driver Name with Scheduled Date.
- Updated [TECHNICAL.md](../../TECHNICAL.md), [memory.md](../memory.md), and the Iteration 18 checklist.

### Verification

- `npm test`: 209 passed.
- `npx tsc --noEmit`, focused ESLint, `npx prisma validate`, and source/documentation whitespace checks passed.
- Database migration is not applied. The `.env` and `.env.local` configurations point to different databases, and the numbering migration is pending on both status checks; the vehicle-method migration is also pending on the `.env` target. Applying to an unconfirmed database could affect the wrong data.

Please confirm which configured database should receive migration `20261119130200_add_delivery_numbers`; existing deliveries will not receive numbers until it is applied.

### user

Both configured databases.

### agent

Applied the approved migrations to both targets:

- The `.env.local` database received `20261119130200_add_delivery_numbers`.
- The default `.env` database received `20261119110805_add_delivery_vehicle_methods` followed by `20261119130200_add_delivery_numbers`.
- `prisma migrate status` now reports both databases up to date. Backfill checks found one delivery with a valid unique Manila-date number and current counter in `.env.local`; the `.env` database had no delivery rows.

Updated the delivery deployment notes in [TECHNICAL.md](../../TECHNICAL.md), project memory, and the Iteration 18 checklist.

### user

Yes, stop the workspace process and regenerate.

### agent

Stopped the approved Next.js process that held the Prisma query-engine DLL and ran standard `npx prisma generate` successfully. The generated Prisma client now connects normally; read-only queries succeeded against both configured databases (one delivery/counter on `.env.local`, none on `.env`). This avoids the unusable engine-less client from the earlier `PRISMA_GENERATE_NO_ENGINE=1` attempt.

Final validation passed after regeneration: all 209 tests, TypeScript, focused ESLint, Prisma validation, and source/documentation whitespace checks. Updated project memory and completed the remaining Iteration 18 checklist item.

### user
