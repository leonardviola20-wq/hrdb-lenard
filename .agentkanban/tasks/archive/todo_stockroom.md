# Iteration 1

- [x] Add Stockroom-only product-row stock action with add-quantity and set-on-hand dialog modes, targeted to the product's assigned location.
- [x] Add authenticated transactional stock API and validation; preserve reservations and safely set up catalog-only products as managed with zero stock.
- [x] Remove aggregate stock adjustment fields and stock-mutating behavior from both Edit Product forms and the product-edit API/parser; keep persisted on-hand/reserved fields.
- [x] Explain Reorder Level in product create/edit forms and update technical documentation/project memory.
- [x] Add focused stock-update/parser tests; run TypeScript, focused lint, and full tests. Browser verification was attempted but the shared local page is unauthenticated.

# Iteration 2

- [x] Auto-generate the next unused editable SKU without overwriting manual edits; add `pack` to create/edit UOM validation and focused tests.
- [x] Show all source-area products in the Delivery item selector, including zero-stock/unconfigured items with red availability and disabled selection; omit SKU/category text and test filtering/eligibility.
- [x] Add a shared persisted Van/Car driver default and Motorcycle name, authenticated read/update behavior, and defaults loaded into new Delivery forms.
- [x] Fix Driver Name / Scheduled Date alignment and verify the selector, plus button, and date control share consistent dimensions.
- [x] Replace status filter with four status tabs, remove Source Area filter, rename Destination to Branch, and add Driver after Method.
- [x] Add Pending-only delivery deletion with confirmation and serializable reservation release; add focused deletion/reservation tests.
- [x] Simplify Delivery Details metadata, remove the Items heading, and print only the delivery sheet and item table.
- [x] Add the shared-driver schema migration; update `TECHNICAL.md` and project memory.
- [x] Run Purchasing tests, TypeScript, focused ESLint, Prisma validation, and migration status for both configured databases.
- [ ] Verify alignment, status tabs, delete confirmation, and printing in an authenticated browser session; the available browser session is unauthenticated.

# Iteration 3

- [x] Add an in-app Delivery print preview with Branch/Date on the first row and Driver beneath.
- [x] Add the Description, Quantity, and blank Actual Count columns, totals row, and Notes section at the bottom of the print sheet.
- [x] Print only the preview sheet and keep Actual Count as a print-only handwriting field.
- [x] Update documentation and verify with TypeScript and focused lint.

# Iteration 4

- [x] Use Letter portrait and compact print-only typography/spacing sized for 25 item rows on one page.
- [x] Hide the Print Preview title and delivery control number in print while retaining them in the in-app preview; begin printed content with Branch, Date, and Driver.
- [x] Update documentation and verify TypeScript, focused lint, and Next build.

# Iteration 5

- [x] Remove the nested in-app print preview and keep one Print Preview button that invokes the browser print preview directly.
- [x] Use Delivery Details as the print target and hide its title/control number and controls on paper.
- [x] Preserve the compact Letter layout, handwritten Actual Count column/totals, and bottom Notes; update documentation and validate.
- [ ] Verify printed output in an authenticated browser session when available.

# Iteration 6

- [x] Resolve the selected employer logo and branch-assigned address through an authorized Purchasing endpoint; add focused resolver tests.
- [x] Load receipt branding when viewing a delivery, display it in Details/print, and surface missing-branding errors.
- [x] Paginate receipts in 25-item pages; anchor Footer Totals and boxed Notes to the bottom of the final page only.
- [x] Update technical documentation/project memory and validate with focused tests, TypeScript, lint, and a production build.
- [ ] Verify logos, branch addresses, and multi-page print layout in an authenticated browser session when available.

# Iteration 7

- [x] Resolve the Arya 2 receipt address from the Employer record assigned to Branch “Arya Level 1”, using its Full Address.
- [x] Add regression coverage, update technical documentation/project memory, and run focused Delivery tests, lint, and TypeScript validation.

# Iteration 8

- [x] Align the Stockroom plus action in a fixed-width table column so product names and SKUs share a left edge.
- [x] Replace the New Delivery driver add/picker with a Driver dropdown listing eligible drivers.
- [x] Move Stockroom/Commissary source selection next to Add Item in New and Edit Delivery.
- [x] Simplify Add Delivery Item to Search Item, a live native listbox with five visible rows and scrolling, and selected-item quantity/add controls.
- [x] Update technical documentation/project memory and validate focused lint, Delivery tests, and TypeScript.

# Iteration 9

- [x] Update the printable Delivery Details receipt labels, metadata typography, logo size, and text color.
- [x] Add Unit and empty per-item Check columns while preserving Quantity, Actual Count, and totals.
- [x] Update receipt documentation/project memory and validate the print UI with focused lint, tests, TypeScript, and a production build.
- [x] Verify printed output in the authenticated shared Delivery page during Iteration 12.

# Iteration 10

- [x] Rename the item quantity/count headers to “Qty” and “- Count”; add Remarks after Check.
- [x] Enlarge the print logo slightly more while preserving all previous black-text, label/value, and footer refinements.
- [x] Update receipt documentation/project memory and validate tests, lint, and production build.
- [x] Verify the final printed layout in the authenticated shared Delivery page during Iteration 12.

# Iteration 11

- [x] Add an explicit hidden empty option to the Add Delivery Item listbox so selecting its first item triggers the controlled selection change.
- [x] Keep the five visible rows and existing eligibility/quantity/source/duplicate checks unchanged.
- [x] Verify in the authenticated Delivery page that selecting the first available item enables Add Item immediately; update documentation/project memory and validate.

# Iteration 12

- [x] Rename the printed header to Count and adjust Description/Count widths to 36%/14%, keeping all six columns totaling 100%.
- [x] Right-align the Date metadata label and value to match Address while preserving Branch/Driver placement.
- [x] Update receipt documentation/project memory and verify print styles in the shared authenticated page.
- [x] Run full tests, focused ESLint, and production build/type-check.

# Iteration 13

- [x] Place Source Selector before Add Item in the responsive New Delivery item-control row.
- [x] Align Driver Name (dropdown and manual input) with Scheduled Date using matching label spacing and 38px control heights.
- [x] Update delivery documentation/project memory and verify the shared form at desktop and narrow widths.
- [x] Run focused lint, relevant tests if present, and production build/type-check.

# Iteration 14

- [x] Box Delivery Details as Branch/Driver, Delivery Date/Delivery Method, then full-width Delivery Code; reduce print-only value font size.
- [x] Use square thin-border print boxes and banded item rows while preserving receipt columns, pagination, and footer behavior.
- [x] Remove Catalog Only from the stock-status filter, remove Delivery Page links on Stockroom/Commissary, and move Add Product to the toolbar's left edge.
- [x] Update docs/memory and verify both inventory pages and Letter print output at relevant widths.
- [x] Run focused ESLint, tests, and production build/type-check.

# Iteration 15

- [x] Let Search fill available toolbar space while retaining responsive filters and the left-aligned Add Product action.
- [x] Limit Stockroom and Commissary lists to at most eight visible rows with internal scrolling and a sticky header.
- [x] Hide summary cards on mobile while retaining the inventory list and filters.
- [x] Align subtitles with titles in the shared PageHeader whenever leading content is present.
- [x] Update docs/memory and verify toolbar, list, cards, and header on desktop/mobile; run lint, tests, and build/type-check.

# Iteration 16

- [x] Align the Delivery Details Address block to the top-right; place a blank print-only Date Received field beside Delivery Code in the final metadata row; add a “Delivery Form” heading below the logo/address row, closely above the details card and in print.
- [x] Change the receipt table to No., Description, SKU, Qty, Unit, Check; number continuously across pages and remove Count, checkbox, and per-item Remarks.
- [x] Reflow table widths and totals while preserving delivery Notes, 25-item pagination, Letter print layout, and banded rows.
- [x] Update documentation and project memory; verify the receipt content/layout and numbering logic; run focused lint, tests, and production build/type-check.
