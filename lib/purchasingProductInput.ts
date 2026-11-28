export type PurchasingInventoryArea = "STOCKROOM" | "COMMISSARY";
export const PURCHASING_ASSIGNED_LOCATIONS = ["Stockroom", "Commissary"] as const;
export const PURCHASING_UNITS = ["pcs", "boxes", "kg", "liters", "reams", "pack"] as const;
export const PURCHASING_PIECES_PER_CASE = 24;
export const MAX_PURCHASING_QUANTITY = 2_147_483_647;
export type PurchasingAssignedLocation = typeof PURCHASING_ASSIGNED_LOCATIONS[number];
export type PurchasingStockUpdateAction = { mode: "ADD" | "SET"; quantity: number; quantityUnit?: string };

type CategoryReference = { id: number; inventoryArea: PurchasingInventoryArea };
type SubCategoryReference = { categoryId: number; inventoryArea: PurchasingInventoryArea };
type ProductNameReference = { id: number; name: string };

export type EditPurchasingProductAction = {
  action: "edit";
  name: string;
  sku: string;
  categoryId: number;
  subCategoryId: number;
  unit: string | null;
  branch: string | null;
  reorderLevel: number;
  unitCost: number | null;
  setupAsManaged: boolean;
};

export type AssignPurchasingProductAction = {
  action: "assign";
  inventoryArea: PurchasingInventoryArea;
  destinationCategoryId?: number;
  destinationSubCategoryId?: number;
};

export type PurchasingProductAction = EditPurchasingProductAction | AssignPurchasingProductAction;

type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function isValidPurchasingCategoryPair(
  category: CategoryReference | null,
  subCategory: SubCategoryReference | null,
  inventoryArea: PurchasingInventoryArea,
) {
  return Boolean(
    category
    && subCategory
    && category.inventoryArea === inventoryArea
    && subCategory.inventoryArea === inventoryArea
    && subCategory.categoryId === category.id,
  );
}

export function isPurchasingAssignedLocation(value: string): value is PurchasingAssignedLocation {
  return PURCHASING_ASSIGNED_LOCATIONS.some((location) => location === value);
}

export function isPurchasingUnit(value: string): boolean {
  return PURCHASING_UNITS.some((unit) => unit === value);
}

export function isPurchasingQuantityUnit(value: string): boolean {
  return value === "cases" || isPurchasingUnit(value);
}

export function convertPurchasingQuantityToBaseUnits(
  quantity: number,
  quantityUnit: string | null | undefined,
  productUnit: string | null,
): number | null {
  if (!Number.isSafeInteger(quantity) || quantity < 0 || !productUnit) return null;
  const entryUnit = quantityUnit || productUnit;
  if (entryUnit === productUnit) {
    return quantity <= MAX_PURCHASING_QUANTITY ? quantity : null;
  }
  if (productUnit !== "pcs" || entryUnit !== "cases") return null;
  const pieces = quantity * PURCHASING_PIECES_PER_CASE;
  return Number.isSafeInteger(pieces) && pieces <= MAX_PURCHASING_QUANTITY ? pieces : null;
}

export function formatPurchasingStockQuantity(quantity: number, unit: string | null): string {
  const baseQuantity = `${quantity} ${unit || ""}`.trim();
  if (unit !== "pcs" || !Number.isSafeInteger(quantity) || quantity < 0) return baseQuantity;

  const cases = Math.floor(quantity / PURCHASING_PIECES_PER_CASE);
  const remainingPieces = quantity % PURCHASING_PIECES_PER_CASE;
  const caseLabel = `${cases} ${cases === 1 ? "case" : "cases"}`;
  const remainder = remainingPieces > 0 ? ` + ${remainingPieces} pcs` : "";
  return `${quantity} pcs (${caseLabel}${remainder})`;
}

export function generatePurchasingSku(prefix: string, suffix: string, existingSkus: readonly string[]) {
  const normalizedPrefix = prefix.trim().toUpperCase();
  const normalizedSuffix = suffix.trim().toUpperCase();
  if (!normalizedPrefix || !normalizedSuffix) return "";

  const existing = new Set(existingSkus.map((sku) => sku.trim().toUpperCase()));
  for (let sequence = 1; Number.isSafeInteger(sequence); sequence += 1) {
    const candidate = `${normalizedPrefix}-${normalizedSuffix}-${String(sequence).padStart(3, "0")}`;
    if (!existing.has(candidate)) return candidate;
  }
  throw new RangeError("No available SKU sequence remains");
}

export function parsePurchasingStockUpdate(body: unknown): ParseResult<PurchasingStockUpdateAction> {
  if (!isRecord(body)) return { ok: false, error: "Invalid stock update" };
  if (body.mode !== "ADD" && body.mode !== "SET") {
    return { ok: false, error: "Select Add quantity or Set on-hand quantity" };
  }
  const quantity = nonNegativeSafeInteger(body.quantity);
  if (quantity === null) return { ok: false, error: "Enter a whole number quantity zero or greater" };
  if (body.mode === "ADD" && quantity === 0) return { ok: false, error: "Quantity to add must be greater than zero" };
  if (body.quantityUnit !== undefined
    && (typeof body.quantityUnit !== "string" || !isPurchasingQuantityUnit(body.quantityUnit))) {
    return { ok: false, error: "Select a valid quantity unit" };
  }
  return {
    ok: true,
    value: {
      mode: body.mode,
      quantity,
      ...(typeof body.quantityUnit === "string" ? { quantityUnit: body.quantityUnit } : {}),
    },
  };
}

export function hasTargetProductNameConflict(productId: number, name: string, candidates: ProductNameReference[]) {
  const normalizedName = name.trim().toLowerCase();
  return candidates.some((candidate) => candidate.id !== productId && candidate.name.trim().toLowerCase() === normalizedName);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveInteger(value: unknown) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function nonNegativeSafeInteger(value: unknown) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function parsePurchasingProductAction(body: unknown): ParseResult<PurchasingProductAction> {
  if (!isRecord(body)) return { ok: false, error: "Invalid product update" };

  if (body.action === "assign") {
    if (body.inventoryArea !== "STOCKROOM" && body.inventoryArea !== "COMMISSARY") {
      return { ok: false, error: "Select a valid inventory area" };
    }
    const destinationCategoryId = body.destinationCategoryId == null || body.destinationCategoryId === ""
      ? undefined
      : positiveInteger(body.destinationCategoryId);
    const destinationSubCategoryId = body.destinationSubCategoryId == null || body.destinationSubCategoryId === ""
      ? undefined
      : positiveInteger(body.destinationSubCategoryId);
    if (body.destinationCategoryId != null && body.destinationCategoryId !== "" && !destinationCategoryId) {
      return { ok: false, error: "Select a valid destination category" };
    }
    if (body.destinationSubCategoryId != null && body.destinationSubCategoryId !== "" && !destinationSubCategoryId) {
      return { ok: false, error: "Select a valid destination sub-category" };
    }
    if (destinationSubCategoryId && !destinationCategoryId) {
      return { ok: false, error: "Select a destination category before its sub-category" };
    }
    return {
      ok: true,
      value: {
        action: "assign",
        inventoryArea: body.inventoryArea,
        ...(destinationCategoryId ? { destinationCategoryId } : {}),
        ...(destinationSubCategoryId ? { destinationSubCategoryId } : {}),
      },
    };
  }

  if (body.action !== "edit") return { ok: false, error: "Select a valid product action" };

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const sku = typeof body.sku === "string" ? body.sku.trim().toUpperCase() : "";
  const categoryId = positiveInteger(body.categoryId);
  const subCategoryId = positiveInteger(body.subCategoryId);
  const reorderLevel = Number(body.reorderLevel);
  const unitCost = body.unitCost == null || body.unitCost === "" ? null : Number(body.unitCost);
  const unit = typeof body.unit === "string" ? body.unit.trim() || null : body.unit == null ? null : undefined;
  const branch = typeof body.branch === "string" ? body.branch.trim() || null : body.branch == null ? null : undefined;
  const setupAsManaged = body.setupAsManaged === undefined ? false : body.setupAsManaged;

  if (!name || name.length > 150) return { ok: false, error: "Product name must be between 1 and 150 characters" };
  if (!sku || sku.length > 80) return { ok: false, error: "A valid SKU is required" };
  if (!categoryId || !subCategoryId) return { ok: false, error: "Select a category and sub-category" };
  if (!Number.isInteger(reorderLevel) || reorderLevel < 0) return { ok: false, error: "Reorder level must be zero or greater" };
  if (unit === undefined || (unit !== null && !isPurchasingUnit(unit))) {
    return { ok: false, error: "Select a valid unit of measure" };
  }
  if (branch === undefined) return { ok: false, error: "Select a valid assigned branch or warehouse" };
  if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0 || unitCost > 9999999999.99)) {
    return { ok: false, error: "Unit cost must be between zero and 9,999,999,999.99" };
  }
  if (typeof setupAsManaged !== "boolean") return { ok: false, error: "Invalid catalog setup selection" };
  if (setupAsManaged && (!unit || !branch)) return { ok: false, error: "Select a unit and branch to set up this product" };

  return {
    ok: true,
    value: {
      action: "edit",
      name,
      sku,
      categoryId,
      subCategoryId,
      unit,
      branch,
      reorderLevel,
      unitCost,
      setupAsManaged,
    },
  };
}
