import assert from "node:assert/strict";
import test from "node:test";
import { convertPurchasingQuantityToBaseUnits, formatPurchasingStockQuantity, generatePurchasingSku, hasTargetProductNameConflict, isPurchasingAssignedLocation, isPurchasingUnit, isValidPurchasingCategoryPair, parsePurchasingProductAction, parsePurchasingStockUpdate } from "./purchasingProductInput";

test("case quantities convert to whole pieces only for pcs products", () => {
  assert.equal(convertPurchasingQuantityToBaseUnits(2, "cases", "pcs"), 48);
  assert.equal(convertPurchasingQuantityToBaseUnits(3, "pcs", "pcs"), 3);
  assert.equal(convertPurchasingQuantityToBaseUnits(2, "cases", "boxes"), null);
  assert.equal(convertPurchasingQuantityToBaseUnits(89_478_486, "cases", "pcs"), null);
  assert.equal(convertPurchasingQuantityToBaseUnits(-1, "pcs", "pcs"), null);
});

test("piece stock displays its complete case-and-piece breakdown", () => {
  assert.equal(formatPurchasingStockQuantity(48, "pcs"), "48 pcs (2 cases)");
  assert.equal(formatPurchasingStockQuantity(30, "pcs"), "30 pcs (1 case + 6 pcs)");
  assert.equal(formatPurchasingStockQuantity(5, "boxes"), "5 boxes");
});

test("assigned purchasing locations are limited to Stockroom and Commissary", () => {
  assert.equal(isPurchasingAssignedLocation("Stockroom"), true);
  assert.equal(isPurchasingAssignedLocation("Commissary"), true);
  assert.equal(isPurchasingAssignedLocation("Warehouse"), false);
  assert.equal(isPurchasingAssignedLocation("North Branch"), false);
});

test("generated SKUs use the next unused sequence and normalize case", () => {
  assert.equal(generatePurchasingSku("food", "canned", ["FOOD-CANNED-001", "food-canned-003"]), "FOOD-CANNED-002");
  assert.equal(generatePurchasingSku("food", "canned", []), "FOOD-CANNED-001");
  assert.equal(generatePurchasingSku("", "canned", []), "");
});

test("Pack is an allowed unit for product creation and editing", () => {
  assert.equal(isPurchasingUnit("pack"), true);
  assert.equal(isPurchasingUnit("crate"), false);
  const result = parsePurchasingProductAction({
    action: "edit",
    name: "Tomato Paste",
    sku: "TP-01",
    categoryId: 2,
    subCategoryId: 5,
    unit: "pack",
    branch: "Stockroom",
    reorderLevel: 0,
    unitCost: null,
  });
  assert.equal(result.ok, true);
});

test("product edits normalize fields and accept an unchanged catalog-only item", () => {
  const result = parsePurchasingProductAction({
    action: "edit",
    name: "  Tomato Paste ",
    sku: " tp-01 ",
    categoryId: "2",
    subCategoryId: "5",
    unit: null,
    branch: null,
    reorderLevel: "0",
    unitCost: "",
  });

  assert.equal(result.ok, true);
  if (!result.ok || result.value.action !== "edit") return;
  assert.equal(result.value.name, "Tomato Paste");
  assert.equal(result.value.sku, "TP-01");
  assert.equal(result.value.unit, null);
  assert.equal(result.value.branch, null);
  assert.equal(result.value.setupAsManaged, false);
});

test("product edit payloads no longer expose stock-adjustment fields", () => {
  const result = parsePurchasingProductAction({
    action: "edit",
    name: "Tomato Paste",
    sku: "TP-01",
    categoryId: 2,
    subCategoryId: 5,
    unit: "pcs",
    branch: "Stockroom",
    reorderLevel: 0,
    unitCost: null,
    availableStock: 12,
    stockLocation: "Commissary",
  });

  assert.equal(result.ok, true);
  if (!result.ok || result.value.action !== "edit") return;
  assert.equal("availableStock" in result.value, false);
  assert.equal("stockLocation" in result.value, false);
});

test("stock updates accept add and set modes with non-negative whole-number quantities", () => {
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "ADD", quantity: "5" }), {
    ok: true,
    value: { mode: "ADD", quantity: 5 },
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "SET", quantity: "0" }), {
    ok: true,
    value: { mode: "SET", quantity: 0 },
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "ADD", quantity: "0" }), {
    ok: false,
    error: "Quantity to add must be greater than zero",
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "SET", quantity: "-1" }), {
    ok: false,
    error: "Enter a whole number quantity zero or greater",
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "REMOVE", quantity: 1 }), {
    ok: false,
    error: "Select Add quantity or Set on-hand quantity",
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "ADD", quantity: "2", quantityUnit: "cases" }), {
    ok: true,
    value: { mode: "ADD", quantity: 2, quantityUnit: "cases" },
  });
  assert.deepEqual(parsePurchasingStockUpdate({ mode: "ADD", quantity: "2", quantityUnit: "cartons" }), {
    ok: false,
    error: "Select a valid quantity unit",
  });
});

test("catalog-only setup requires both a valid unit and branch", () => {
  const result = parsePurchasingProductAction({
    action: "edit",
    name: "Tomato Paste",
    sku: "TP-01",
    categoryId: 2,
    subCategoryId: 5,
    unit: "pcs",
    branch: null,
    reorderLevel: 0,
    unitCost: null,
    setupAsManaged: true,
  });

  assert.deepEqual(result, { ok: false, error: "Select a unit and branch to set up this product" });
});

test("product edits reject unit costs outside the database decimal range", () => {
  const result = parsePurchasingProductAction({
    action: "edit",
    name: "Tomato Paste",
    sku: "TP-01",
    categoryId: 2,
    subCategoryId: 5,
    unit: null,
    branch: null,
    reorderLevel: 0,
    unitCost: 10000000000,
  });

  assert.deepEqual(result, { ok: false, error: "Unit cost must be between zero and 9,999,999,999.99" });
});

test("area assignment permits automatic category mapping but rejects a sub-category without a category", () => {
  const automatic = parsePurchasingProductAction({ action: "assign", inventoryArea: "COMMISSARY" });
  assert.deepEqual(automatic, { ok: true, value: { action: "assign", inventoryArea: "COMMISSARY" } });

  const invalid = parsePurchasingProductAction({
    action: "assign",
    inventoryArea: "COMMISSARY",
    destinationSubCategoryId: 4,
  });
  assert.deepEqual(invalid, { ok: false, error: "Select a destination category before its sub-category" });
});

test("category pairs must belong to the requested inventory area and parent", () => {
  const category = { id: 8, inventoryArea: "COMMISSARY" as const };
  assert.equal(isValidPurchasingCategoryPair(category, { categoryId: 8, inventoryArea: "COMMISSARY" }, "COMMISSARY"), true);
  assert.equal(isValidPurchasingCategoryPair(category, { categoryId: 8, inventoryArea: "STOCKROOM" }, "COMMISSARY"), false);
  assert.equal(isValidPurchasingCategoryPair(category, { categoryId: 9, inventoryArea: "COMMISSARY" }, "COMMISSARY"), false);
});

test("destination name conflicts ignore case but not the product being moved", () => {
  assert.equal(hasTargetProductNameConflict(1, "Tomato Paste", [{ id: 1, name: "Tomato Paste" }, { id: 2, name: "tomato paste" }]), true);
  assert.equal(hasTargetProductNameConflict(1, "Tomato Paste", [{ id: 1, name: "Tomato Paste" }, { id: 2, name: "Tomato Sauce" }]), false);
});
