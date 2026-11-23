import assert from "node:assert/strict";
import test from "node:test";
import {
  getPurchasingAggregateAvailableStock,
  getPurchasingAvailableStock,
  getPurchasingProductDeletionBlockReason,
  getPurchasingStockStatus,
  getPurchasingTotalOnHand,
  getSuggestedPurchasingSku,
  planPurchasingStockUpdate,
} from "./purchasingInventory";

test("purchasing stock status handles empty, low, and healthy stock", () => {
  assert.equal(getPurchasingStockStatus(0, 5), "OUT_OF_STOCK");
  assert.equal(getPurchasingStockStatus(3, 5), "LOW_STOCK");
  assert.equal(getPurchasingStockStatus(6, 5), "IN_STOCK");
});

test("purchasing available stock never becomes negative", () => {
  assert.equal(getPurchasingAvailableStock(10, 3), 7);
  assert.equal(getPurchasingAvailableStock(2, 5), 0);
});

test("aggregate stock totals available and on-hand quantities across locations", () => {
  const stocks = [
    { branch: "Warehouse", onHand: 10, reserved: 3 },
    { branch: "North", onHand: 4, reserved: 1 },
  ];
  assert.equal(getPurchasingAggregateAvailableStock(stocks), 10);
  assert.equal(getPurchasingTotalOnHand(stocks), 14);
});

test("product deletion requires zero stock and no delivery history", () => {
  assert.equal(getPurchasingProductDeletionBlockReason([], 0), null);
  assert.equal(getPurchasingProductDeletionBlockReason([{ onHand: 0, reserved: 0 }], 0), null);
  assert.equal(getPurchasingProductDeletionBlockReason([{ onHand: 1, reserved: 0 }], 0), "HAS_STOCK");
  assert.equal(getPurchasingProductDeletionBlockReason([{ onHand: 0, reserved: 1 }], 0), "HAS_STOCK");
  assert.equal(getPurchasingProductDeletionBlockReason([], 1), "HAS_DELIVERY_HISTORY");
  assert.equal(getPurchasingProductDeletionBlockReason([], Number.NaN), "INVALID_DATA");
});

test("stock updates add to on-hand or set an exact quantity at one assigned location", () => {
  assert.deepEqual(planPurchasingStockUpdate({ onHand: 10, reserved: 3 }, "ADD", 4), {
    ok: true,
    nextOnHand: 14,
  });
  assert.deepEqual(planPurchasingStockUpdate({ onHand: 10, reserved: 3 }, "SET", 8), {
    ok: true,
    nextOnHand: 8,
  });
  assert.deepEqual(planPurchasingStockUpdate(null, "SET", 0), {
    ok: true,
    nextOnHand: 0,
  });
});

test("stock updates preserve reservations and enforce valid quantities and database limits", () => {
  assert.deepEqual(planPurchasingStockUpdate({ onHand: 10, reserved: 3 }, "SET", 2), {
    ok: false,
    reason: "RESERVATION_CONFLICT",
  });
  assert.deepEqual(planPurchasingStockUpdate({ onHand: 10, reserved: 11 }, "ADD", 2), {
    ok: false,
    reason: "INVALID_STOCK_BALANCE",
  });
  assert.deepEqual(planPurchasingStockUpdate({ onHand: 2_147_483_647, reserved: 0 }, "ADD", 1), {
    ok: false,
    reason: "QUANTITY_OUT_OF_RANGE",
  });
  assert.deepEqual(planPurchasingStockUpdate(null, "ADD", 0), {
    ok: false,
    reason: "INVALID_QUANTITY",
  });
  assert.deepEqual(planPurchasingStockUpdate(null, "SET", 2_147_483_648), {
    ok: false,
    reason: "QUANTITY_OUT_OF_RANGE",
  });
});

test("purchasing SKU uses codes or category-name prefixes", () => {
  assert.equal(getSuggestedPurchasingSku("ELEC", "Electronics", "LAP", "Laptops", 1), "ELEC-LAP-001");
  assert.equal(getSuggestedPurchasingSku(null, "Office Equipment", null, "Printers", 12), "OFFI-PRIN-012");
});
