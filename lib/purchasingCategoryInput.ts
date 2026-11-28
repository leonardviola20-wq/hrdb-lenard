export type PurchasingInventoryArea = "STOCKROOM" | "COMMISSARY";
export type PurchasingCategoryEdit = {
  inventoryArea: PurchasingInventoryArea;
  name: string;
  code: string | null;
  description: string | null;
};
export type PurchasingCategoryTransfer = {
  sourceInventoryArea: PurchasingInventoryArea;
  destinationInventoryArea: PurchasingInventoryArea;
};

type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseEdit(body: unknown, label: "Category" | "Sub-category"): ParseResult<PurchasingCategoryEdit> {
  if (!isRecord(body)) return { ok: false, error: `Invalid ${label.toLowerCase()} update` };
  if (body.inventoryArea !== "STOCKROOM" && body.inventoryArea !== "COMMISSARY") {
    return { ok: false, error: "Select a valid inventory area" };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) {
    return { ok: false, error: `${label} name must be between 1 and 100 characters` };
  }
  if (body.code != null && typeof body.code !== "string") {
    return { ok: false, error: `${label} code must be text` };
  }
  if (body.description != null && typeof body.description !== "string") {
    return { ok: false, error: `${label} description must be text` };
  }

  return {
    ok: true,
    value: {
      inventoryArea: body.inventoryArea,
      name,
      code: typeof body.code === "string" ? body.code.trim() || null : null,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
    },
  };
}

export function parsePurchasingCategoryEdit(body: unknown) {
  return parseEdit(body, "Category");
}

export function parsePurchasingSubCategoryEdit(body: unknown) {
  return parseEdit(body, "Sub-category");
}

export function parsePurchasingCategoryTransfer(body: unknown): ParseResult<PurchasingCategoryTransfer> {
  if (!isRecord(body)) return { ok: false, error: "Invalid category transfer" };
  if (body.sourceInventoryArea !== "STOCKROOM" && body.sourceInventoryArea !== "COMMISSARY") {
    return { ok: false, error: "Select a valid source inventory area" };
  }
  if (body.destinationInventoryArea !== "STOCKROOM" && body.destinationInventoryArea !== "COMMISSARY") {
    return { ok: false, error: "Select a valid destination inventory area" };
  }
  if (body.sourceInventoryArea === body.destinationInventoryArea) {
    return { ok: false, error: "Select a different destination inventory area" };
  }

  return {
    ok: true,
    value: {
      sourceInventoryArea: body.sourceInventoryArea,
      destinationInventoryArea: body.destinationInventoryArea,
    },
  };
}

export function hasNoAssignedProducts(productCount: number) {
  return Number.isSafeInteger(productCount) && productCount === 0;
}

export function hasPurchasingCategoryTransferProductConflict(
  sourceProductNames: readonly string[],
  destinationProductNames: readonly string[],
) {
  const normalize = (name: string) => name.trim().toLowerCase();
  const sourceNames = new Set<string>();
  for (const name of sourceProductNames) {
    const normalized = normalize(name);
    if (sourceNames.has(normalized)) return true;
    sourceNames.add(normalized);
  }

  const destinationNames = new Set(destinationProductNames.map(normalize));
  return [...sourceNames].some((name) => destinationNames.has(name));
}
