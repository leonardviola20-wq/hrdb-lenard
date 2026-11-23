export type PurchasingStockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export type PurchasingStockBalance = { branch: string; onHand: number; reserved: number };

export type PurchasingStockUpdateMode = "ADD" | "SET";
export type PurchasingStockUpdate =
  | { ok: true; nextOnHand: number }
  | { ok: false; reason: "INVALID_QUANTITY" | "INVALID_STOCK_BALANCE" | "RESERVATION_CONFLICT" | "QUANTITY_OUT_OF_RANGE" };

const MAX_STOCK_QUANTITY = 2_147_483_647;

export function getPurchasingStockStatus(availableQuantity: number, reorderLevel: number): PurchasingStockStatus {
  if (availableQuantity <= 0) return "OUT_OF_STOCK";
  if (availableQuantity <= reorderLevel) return "LOW_STOCK";
  return "IN_STOCK";
}

export function getPurchasingAvailableStock(onHand: number, reserved: number): number {
  return Math.max(0, onHand - reserved);
}

export function getPurchasingAggregateAvailableStock(stocks: readonly PurchasingStockBalance[]): number {
  return stocks.reduce((total, stock) => total + getPurchasingAvailableStock(stock.onHand, stock.reserved), 0);
}

export function getPurchasingTotalOnHand(stocks: readonly PurchasingStockBalance[]): number {
  return stocks.reduce((total, stock) => total + stock.onHand, 0);
}

export type PurchasingProductDeletionBlockReason = "INVALID_DATA" | "HAS_DELIVERY_HISTORY" | "HAS_STOCK";

export function getPurchasingProductDeletionBlockReason(
  stocks: readonly Pick<PurchasingStockBalance, "onHand" | "reserved">[],
  deliveryHistoryCount: number,
): PurchasingProductDeletionBlockReason | null {
  if (!Number.isSafeInteger(deliveryHistoryCount) || deliveryHistoryCount < 0) return "INVALID_DATA";
  if (deliveryHistoryCount > 0) return "HAS_DELIVERY_HISTORY";
  if (stocks.some((stock) => !Number.isSafeInteger(stock.onHand) || !Number.isSafeInteger(stock.reserved)
    || stock.onHand !== 0 || stock.reserved !== 0)) {
    return "HAS_STOCK";
  }
  return null;
}

export function planPurchasingStockUpdate(
  stock: Pick<PurchasingStockBalance, "onHand" | "reserved"> | null,
  mode: PurchasingStockUpdateMode,
  quantity: number,
): PurchasingStockUpdate {
  if (!Number.isSafeInteger(quantity) || quantity < 0 || (mode === "ADD" && quantity === 0)) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }
  if (mode !== "ADD" && mode !== "SET") return { ok: false, reason: "INVALID_QUANTITY" };
  if (stock && (!Number.isInteger(stock.onHand) || !Number.isInteger(stock.reserved)
    || stock.onHand < 0 || stock.reserved < 0 || stock.reserved > stock.onHand
    || stock.onHand > MAX_STOCK_QUANTITY)) {
    return { ok: false, reason: "INVALID_STOCK_BALANCE" };
  }

  const onHand = stock?.onHand ?? 0;
  const reserved = stock?.reserved ?? 0;
  const nextOnHand = mode === "ADD" ? onHand + quantity : quantity;
  if (nextOnHand > MAX_STOCK_QUANTITY) return { ok: false, reason: "QUANTITY_OUT_OF_RANGE" };
  if (nextOnHand < reserved) return { ok: false, reason: "RESERVATION_CONFLICT" };

  return { ok: true, nextOnHand };
}

export function getSuggestedPurchasingSku(categoryCode: string | null, categoryName: string, subCategoryCode: string | null, subCategoryName: string, sequence: number): string {
  const slugCode = (value: string) => value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase();
  const categoryPrefix = categoryCode?.trim() || slugCode(categoryName);
  const subCategoryPrefix = subCategoryCode?.trim() || slugCode(subCategoryName);
  if (!categoryPrefix || !subCategoryPrefix) return "";
  return `${categoryPrefix}-${subCategoryPrefix}-${String(sequence).padStart(3, "0")}`;
}
