import assert from "node:assert/strict";
import test from "node:test";
import {
  hasPurchasingCategoryTransferProductConflict,
  hasNoAssignedProducts,
  parsePurchasingCategoryEdit,
  parsePurchasingCategoryTransfer,
  parsePurchasingSubCategoryEdit,
} from "./purchasingCategoryInput";

test("category edits trim fields and normalize optional text", () => {
  assert.deepEqual(parsePurchasingCategoryEdit({
    inventoryArea: "STOCKROOM",
    name: "  Beverages ",
    code: "  BEV ",
    description: " ",
  }), {
    ok: true,
    value: {
      inventoryArea: "STOCKROOM",
      name: "Beverages",
      code: "BEV",
      description: null,
    },
  });
});

test("category edits reject invalid areas, names, and optional field types", () => {
  assert.deepEqual(parsePurchasingCategoryEdit({
    inventoryArea: "ALL",
    name: "Beverages",
  }), { ok: false, error: "Select a valid inventory area" });
  assert.deepEqual(parsePurchasingCategoryEdit({
    inventoryArea: "COMMISSARY",
    name: " ",
  }), { ok: false, error: "Category name must be between 1 and 100 characters" });
  assert.deepEqual(parsePurchasingCategoryEdit({
    inventoryArea: "COMMISSARY",
    name: "Beverages",
    description: 5,
  }), { ok: false, error: "Category description must be text" });
});

test("sub-category edit validation uses its own name label", () => {
  assert.deepEqual(parsePurchasingSubCategoryEdit({
    inventoryArea: "STOCKROOM",
    name: " ".repeat(101),
  }), { ok: false, error: "Sub-category name must be between 1 and 100 characters" });
  assert.deepEqual(parsePurchasingSubCategoryEdit(null), {
    ok: false,
    error: "Invalid sub-category update",
  });
});

test("category transfers require distinct valid source and destination areas", () => {
  assert.deepEqual(parsePurchasingCategoryTransfer({
    sourceInventoryArea: "STOCKROOM",
    destinationInventoryArea: "COMMISSARY",
  }), {
    ok: true,
    value: {
      sourceInventoryArea: "STOCKROOM",
      destinationInventoryArea: "COMMISSARY",
    },
  });
  assert.deepEqual(parsePurchasingCategoryTransfer({
    sourceInventoryArea: "STOCKROOM",
    destinationInventoryArea: "STOCKROOM",
  }), { ok: false, error: "Select a different destination inventory area" });
  assert.deepEqual(parsePurchasingCategoryTransfer({
    sourceInventoryArea: "ALL",
    destinationInventoryArea: "COMMISSARY",
  }), { ok: false, error: "Select a valid source inventory area" });
});

test("category transfers reject duplicate product names in the destination or moved category", () => {
  assert.equal(hasPurchasingCategoryTransferProductConflict(
    ["Tomato Paste"],
    ["tomato paste"],
  ), true);
  assert.equal(hasPurchasingCategoryTransferProductConflict(
    ["Tomato Paste", " tomato paste "],
    [],
  ), true);
  assert.equal(hasPurchasingCategoryTransferProductConflict(
    ["Tomato Paste", "Olive Oil"],
    ["Sugar"],
  ), false);
});

test("only catalog entries without assigned products can be deleted", () => {
  assert.equal(hasNoAssignedProducts(0), true);
  assert.equal(hasNoAssignedProducts(1), false);
  assert.equal(hasNoAssignedProducts(-1), false);
  assert.equal(hasNoAssignedProducts(Number.NaN), false);
});
