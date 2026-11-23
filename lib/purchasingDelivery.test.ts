import assert from "node:assert/strict";
import test from "node:test";
import {
  convertPurchasingDeliveryLineToBaseUnits,
  filterPurchasingDeliveryProducts,
  getPurchasingDeliverySourceBranch,
  getPurchasingDeliveryReceiptAddressBranch,
  getPurchasingDeliveryReceiptBranding,
  getPendingPurchasingDeliveryReservationReleases,
  getPurchasingDeliveryTotals,
  getPurchasingDeliveryCounterDate,
  getPurchasingDeliveryReservationDeltas,
  getLocalDateInputValue,
  formatPurchasingDeliveryNumber,
  getPurchasingDeliveryMethodLabel,
  hasDuplicatePurchasingDeliveryItem,
  isPurchasingDeliveryDriver,
  isPurchasingDeliveryDestination,
  isPurchasingDeliveryMethod,
  isPendingPurchasingDeliveryDeletable,
  isSelectablePurchasingDeliveryProduct,
  parsePurchasingDeliveryDate,
  parsePurchasingDeliveryLines,
  parsePurchasingDeliveryDriverInput,
  paginatePurchasingDeliveryReceiptItems,
  PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE,
  PURCHASING_DELIVERY_DESTINATIONS,
  PURCHASING_DELIVERY_METHODS,
} from "./purchasingDelivery";

test("new delivery methods are limited to the requested in-house vehicles", () => {
  assert.deepEqual(PURCHASING_DELIVERY_METHODS.map((method) => method.label), [
    "In-House Driver (Van)",
    "In-House Driver (Motorcycle)",
    "In-House Driver (Car)",
  ]);
  assert.equal(isPurchasingDeliveryMethod("IN_HOUSE_DRIVER_VAN"), true);
  assert.equal(isPurchasingDeliveryMethod("IN_HOUSE_DRIVER_MOTORCYCLE"), true);
  assert.equal(isPurchasingDeliveryMethod("IN_HOUSE_DRIVER_CAR"), true);
  assert.equal(isPurchasingDeliveryMethod("DIRECT_SUPPLIER"), false);
  assert.equal(getPurchasingDeliveryMethodLabel("IN_HOUSE_DRIVER_CAR"), "In-House Driver (Car)");
  assert.equal(getPurchasingDeliveryMethodLabel("DIRECT_SUPPLIER"), "Direct Supplier Drop-shipment");
});

test("delivery destination options and validation match the approved branches", () => {
  assert.deepEqual(PURCHASING_DELIVERY_DESTINATIONS, [
    "Arya 1",
    "Arya 2",
    "Greenhills",
    "Shangri-La",
    "Magnolia",
    "Yasuo",
  ]);
  assert.equal(isPurchasingDeliveryDestination("Arya 1"), true);
  assert.equal(isPurchasingDeliveryDestination("Warehouse"), false);
});

test("delivery receipt branding uses the requested employer logo and exact branch address", () => {
  const employers = [
    { name: "Mizan Food OPC", branches: "Yasuo", logo: "mizan-logo", longAddress: "Yasuo Main Address", shortAddress: "Yasuo Short" },
    { name: "Asiyeh OPC", branches: "Arya 1", logo: "asiyeh-logo", longAddress: " ", shortAddress: "Arya Address" },
  ];

  assert.deepEqual(getPurchasingDeliveryReceiptBranding("Yasuo", employers), {
    logoEmployerName: "Mizan Food OPC",
    logo: "mizan-logo",
    address: "Yasuo Main Address",
  });
  assert.deepEqual(getPurchasingDeliveryReceiptBranding("Arya 1", employers), {
    logoEmployerName: "Asiyeh OPC",
    logo: "asiyeh-logo",
    address: "Arya Address",
  });
  assert.deepEqual(getPurchasingDeliveryReceiptBranding("Magnolia", employers), {
    logoEmployerName: "Asiyeh OPC",
    logo: "asiyeh-logo",
    address: null,
  });
});

test("Arya 2 receipt branding uses the Full Address assigned to Employer Branch Arya Level 1", () => {
  const fullAddress = "Space 276 Level 1 Robinsons Place Manila, Alfresco Midtown, M Adriatico Street, Zone 072 Ermita - Barangay 669, City of Manila, First District, National Capital Region (NCR), 1000";
  const employers = [
    { name: "Asiyeh OPC", branches: "GH Mall", logo: "asiyeh-logo", longAddress: null, shortAddress: null },
    { name: "Kerdar E Nik Inc.", branches: "Arya Level 1", logo: null, longAddress: fullAddress, shortAddress: "Short address" },
  ];

  assert.equal(getPurchasingDeliveryReceiptAddressBranch("Arya 2"), "Arya Level 1");
  assert.equal(getPurchasingDeliveryReceiptAddressBranch("Arya 1"), "Arya 1");
  assert.deepEqual(getPurchasingDeliveryReceiptBranding("Arya 2", employers), {
    logoEmployerName: "Asiyeh OPC",
    logo: "asiyeh-logo",
    address: fullAddress,
  });
});

test("ambiguous delivery receipt branding is not silently assigned to another branch", () => {
  const employers = [
    { name: "Asiyeh OPC", branches: "Greenhills", logo: "first-logo", longAddress: "First Address", shortAddress: null },
    { name: "Asiyeh OPC", branches: "Greenhills", logo: "second-logo", longAddress: "Second Address", shortAddress: null },
  ];

  assert.deepEqual(getPurchasingDeliveryReceiptBranding("Greenhills", employers), {
    logoEmployerName: "Asiyeh OPC",
    logo: null,
    address: null,
  });
});

test("delivery receipt pagination uses 25 items and returns one page for an empty list", () => {
  const items = Array.from({ length: 26 }, (_, index) => index);
  const pages = paginatePurchasingDeliveryReceiptItems(items);

  assert.equal(PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE, 25);
  assert.deepEqual(pages.map((page) => page.length), [25, 1]);
  assert.deepEqual(paginatePurchasingDeliveryReceiptItems([]), [[]]);
  assert.deepEqual(pages.flat(), items);
});

test("delivery driver candidates require the Driver position and an active employee status", () => {
  assert.equal(isPurchasingDeliveryDriver({ position: "Driver", status: "Regular" }), true);
  assert.equal(isPurchasingDeliveryDriver({ position: "Driver", status: "Leave" }), true);
  assert.equal(isPurchasingDeliveryDriver({ position: "Driver", status: "Resigned" }), false);
  assert.equal(isPurchasingDeliveryDriver({ position: "Warehouse Staff", status: "Regular" }), false);
});

test("motorcycle deliveries accept manual names while Van and Car use driver IDs", () => {
  assert.deepEqual(
    parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_MOTORCYCLE", null, "  Alex Rider  "),
    { ok: true, value: { driverEmployeeId: null, courierDetails: "Alex Rider" } },
  );
  assert.deepEqual(
    parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_MOTORCYCLE", null, "  "),
    { ok: true, value: { driverEmployeeId: null, courierDetails: null } },
  );
  assert.equal(parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_MOTORCYCLE", 4, "Alex").ok, false);
  assert.deepEqual(
    parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_VAN", "4", null),
    { ok: true, value: { driverEmployeeId: 4, courierDetails: null } },
  );
  assert.deepEqual(
    parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_CAR", null, null),
    { ok: true, value: { driverEmployeeId: null, courierDetails: null } },
  );
  assert.equal(parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_CAR", null, "Alex").ok, false);
  assert.equal(parsePurchasingDeliveryDriverInput("IN_HOUSE_DRIVER_VAN", "invalid", null).ok, false);
});

test("source locations are derived from the selected inventory area", () => {
  assert.equal(getPurchasingDeliverySourceBranch("STOCKROOM"), "Stockroom");
  assert.equal(getPurchasingDeliverySourceBranch("COMMISSARY"), "Commissary");
});

test("delivery date input uses local calendar parts", () => {
  assert.equal(getLocalDateInputValue(new Date(2026, 10, 9, 23, 45)), "2026-11-09");
});

test("delivery numbers use the Asia/Manila creation date and a minimum two-digit sequence", () => {
  const createdAt = new Date("2026-11-18T16:30:00.000Z");
  assert.equal(formatPurchasingDeliveryNumber(createdAt, 1), "111926-01");
  assert.equal(formatPurchasingDeliveryNumber(createdAt, 100), "111926-100");
  assert.equal(getPurchasingDeliveryCounterDate(createdAt).toISOString(), "2026-11-19T00:00:00.000Z");
  assert.throws(() => formatPurchasingDeliveryNumber(createdAt, 0), RangeError);
});

test("delivery scheduled-date parsing accepts only real ISO calendar dates", () => {
  assert.equal(parsePurchasingDeliveryDate("2026-11-19")?.toISOString(), "2026-11-19T00:00:00.000Z");
  assert.equal(parsePurchasingDeliveryDate("2026-02-30"), null);
  assert.equal(parsePurchasingDeliveryDate("2026-11-19T00:00:00Z"), null);
});

test("delivery line parsing validates source, positive quantities, and duplicate lines", () => {
  assert.deepEqual(parsePurchasingDeliveryLines([
    { productId: "2", sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: "3" },
  ]), {
    ok: true,
    value: [{ productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: 3 }],
  });
  assert.equal(parsePurchasingDeliveryLines([
    { productId: 2, sourceBranch: "Commissary", sourceInventoryArea: "STOCKROOM", quantity: 3 },
  ]).ok, false);
  assert.equal(parsePurchasingDeliveryLines([
    { productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: 3 },
    { productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: 4 },
  ]).ok, false);
  assert.deepEqual(parsePurchasingDeliveryLines([
    { productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: "2", quantityUnit: "cases" },
  ]), {
    ok: true,
    value: [{ productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: 2, quantityUnit: "cases" }],
  });
  assert.equal(parsePurchasingDeliveryLines([
    { productId: 2, sourceBranch: "Stockroom", sourceInventoryArea: "STOCKROOM", quantity: 2, quantityUnit: "cartons" },
  ]).ok, false);
});

test("delivery quantities convert cases to pcs and reject incompatible units", () => {
  const line = {
    productId: 2,
    sourceBranch: "Stockroom",
    sourceInventoryArea: "STOCKROOM" as const,
    quantity: 2,
    quantityUnit: "cases",
  };
  assert.deepEqual(convertPurchasingDeliveryLineToBaseUnits(line, "pcs"), {
    productId: 2,
    sourceBranch: "Stockroom",
    sourceInventoryArea: "STOCKROOM",
    quantity: 48,
  });
  assert.equal(convertPurchasingDeliveryLineToBaseUnits(line, "boxes"), null);
});

test("pending delivery edits compute reservation deltas, including direct-supplier changes", () => {
  const oldItems = [
    { productId: 1, sourceBranch: "Stockroom", quantity: 5 },
    { productId: 2, sourceBranch: "Commissary", quantity: 2 },
  ];
  const newItems = [
    { productId: 1, sourceBranch: "Stockroom", quantity: 3 },
    { productId: 3, sourceBranch: "Stockroom", quantity: 4 },
  ];
  assert.deepEqual(
    getPurchasingDeliveryReservationDeltas(oldItems, newItems, true, true),
    [
      { productId: 1, sourceBranch: "Stockroom", delta: -2 },
      { productId: 2, sourceBranch: "Commissary", delta: -2 },
      { productId: 3, sourceBranch: "Stockroom", delta: 4 },
    ],
  );
  assert.deepEqual(
    getPurchasingDeliveryReservationDeltas(oldItems, newItems, false, true),
    [
      { productId: 1, sourceBranch: "Stockroom", delta: 3 },
      { productId: 3, sourceBranch: "Stockroom", delta: 4 },
    ],
  );
});

test("delivery item filters show unavailable and unconfigured products from the selected source area", () => {
  const products = [
    { id: 1, name: "Tomato Paste", sku: "TP-01", unit: "pcs", catalogOnly: false, inventoryArea: "STOCKROOM" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Stockroom", onHand: 10, reserved: 2 }] },
    { id: 2, name: "Tomato Sauce", sku: "TS-01", unit: "pcs", catalogOnly: false, inventoryArea: "COMMISSARY" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Commissary", onHand: 8, reserved: 0 }] },
    { id: 3, name: "Tomato Can", sku: "TC-01", unit: "pcs", catalogOnly: true, inventoryArea: "STOCKROOM" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Stockroom", onHand: 5, reserved: 0 }] },
    { id: 4, name: "Tomato Powder", sku: "TPO-01", unit: null, catalogOnly: false, inventoryArea: "STOCKROOM" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Stockroom", onHand: 5, reserved: 0 }] },
    { id: 5, name: "Tomato Puree", sku: "TP-02", unit: "pcs", catalogOnly: false, inventoryArea: "STOCKROOM" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Stockroom", onHand: 1, reserved: 1 }] },
    { id: 6, name: "Tomato Juice", sku: "TJ-01", unit: "pcs", catalogOnly: false, inventoryArea: "STOCKROOM" as const, categoryId: 2, subCategoryId: 5, stocks: [{ branch: "Other", onHand: 10, reserved: 0 }] },
  ];

  assert.deepEqual(filterPurchasingDeliveryProducts(products, {
    inventoryArea: "STOCKROOM",
    search: "",
    categoryId: "",
    subCategoryId: "",
    sourceBranch: "Stockroom",
  }).map((product) => product.id), [1, 3, 4, 5, 6]);
  assert.deepEqual(filterPurchasingDeliveryProducts(products, {
    inventoryArea: "STOCKROOM",
    search: "tp-",
    categoryId: "2",
    subCategoryId: "5",
    sourceBranch: "Stockroom",
  }).map((product) => product.id), [1, 5]);
  assert.deepEqual(filterPurchasingDeliveryProducts(products, {
    inventoryArea: "",
    search: "",
    categoryId: "",
    subCategoryId: "",
    sourceBranch: "Stockroom",
  }), []);
});

test("delivery item eligibility keeps zero-stock and unconfigured products visible but disabled", () => {
  assert.equal(isSelectablePurchasingDeliveryProduct({ catalogOnly: false, unit: "pcs" }, 1), true);
  assert.equal(isSelectablePurchasingDeliveryProduct({ catalogOnly: false, unit: "pcs" }, 0), false);
  assert.equal(isSelectablePurchasingDeliveryProduct({ catalogOnly: false, unit: null }, 4), false);
  assert.equal(isSelectablePurchasingDeliveryProduct({ catalogOnly: true, unit: "pcs" }, 4), false);
});

test("only Pending deliveries can be deleted", () => {
  assert.equal(isPendingPurchasingDeliveryDeletable("PENDING"), true);
  assert.equal(isPendingPurchasingDeliveryDeletable("CANCELLED"), false);
  assert.equal(isPendingPurchasingDeliveryDeletable("DELIVERED"), false);
});

test("pending delivery deletion releases reservations only when every reservation is consistent", () => {
  const items = [{ productId: 1, sourceBranch: "Stockroom", quantity: 3 }];
  const stocks = [{ id: 8, productId: 1, branch: "Stockroom", reserved: 5 }];
  assert.deepEqual(getPendingPurchasingDeliveryReservationReleases("PENDING", "IN_HOUSE_DRIVER_VAN", items, stocks), [
    { stockId: 8, quantity: 3 },
  ]);
  assert.equal(getPendingPurchasingDeliveryReservationReleases("PENDING", "IN_HOUSE_DRIVER_VAN", items, []), null);
  assert.equal(getPendingPurchasingDeliveryReservationReleases("PENDING", "IN_HOUSE_DRIVER_VAN", items, [{ ...stocks[0], reserved: 2 }]), null);
  assert.deepEqual(getPendingPurchasingDeliveryReservationReleases("PENDING", "DIRECT_SUPPLIER", items, []), []);
  assert.equal(getPendingPurchasingDeliveryReservationReleases("DELIVERED", "IN_HOUSE_DRIVER_VAN", items, stocks), null);
});

test("duplicate delivery lines are detected by product and source branch", () => {
  const items = [{ productId: 1, sourceBranch: "Warehouse" }];
  assert.equal(hasDuplicatePurchasingDeliveryItem(items, { productId: 1, sourceBranch: "Warehouse" }), true);
  assert.equal(hasDuplicatePurchasingDeliveryItem(items, { productId: 1, sourceBranch: "North" }), false);
});

test("delivery totals include line count and only positive whole-number quantities", () => {
  assert.deepEqual(getPurchasingDeliveryTotals([
    { quantity: "3" },
    { quantity: 2 },
    { quantity: "" },
    { quantity: "1.5" },
  ]), { itemCount: 4, totalQuantity: 5 });
  assert.deepEqual(getPurchasingDeliveryTotals([
    { quantity: "2", quantityUnit: "cases" },
    { quantity: 5, quantityUnit: "pcs" },
  ]), { itemCount: 2, totalQuantity: 53 });
});
