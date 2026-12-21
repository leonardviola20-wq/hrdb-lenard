import { isActiveEmployeeStatus } from "./employeeStatus";
import { convertPurchasingQuantityToBaseUnits, isPurchasingQuantityUnit, PURCHASING_PIECES_PER_CASE } from "./purchasingProductInput";

export type PurchasingInventoryArea = "STOCKROOM" | "COMMISSARY";

export const PURCHASING_DELIVERY_DESTINATIONS = [
  "Arya 1",
  "Arya 2",
  "Greenhills",
  "Shangri-La",
  "Magnolia",
  "Yasuo",
] as const;

export const PURCHASING_DELIVERY_METHODS = [
  { value: "IN_HOUSE_DRIVER_VAN", label: "In-House Driver (Van)" },
  { value: "IN_HOUSE_DRIVER_MOTORCYCLE", label: "In-House Driver (Motorcycle)" },
  { value: "IN_HOUSE_DRIVER_CAR", label: "In-House Driver (Car)" },
] as const;

export type PurchasingDeliveryMethod = typeof PURCHASING_DELIVERY_METHODS[number]["value"];
export type PurchasingDeliveryDestination = typeof PURCHASING_DELIVERY_DESTINATIONS[number];

const deliveryCodePrefixes: Record<PurchasingDeliveryDestination, string> = {
  "Arya 1": "A1",
  "Arya 2": "A2",
  Greenhills: "GH",
  "Shangri-La": "AS",
  Magnolia: "AM",
  Yasuo: "YS",
};

const deliveryMethodLabels: Record<string, string> = {
  IN_HOUSE_FLEET: "Company Fleet / In-House Driver",
  IN_HOUSE_DRIVER_VAN: "In-House Driver (Van)",
  IN_HOUSE_DRIVER_MOTORCYCLE: "In-House Driver (Motorcycle)",
  IN_HOUSE_DRIVER_CAR: "In-House Driver (Car)",
  THIRD_PARTY_COURIER: "Third-Party Courier",
  BRANCH_PICKUP: "Branch Pick-up",
  DIRECT_SUPPLIER: "Direct Supplier Drop-shipment",
};

export type PurchasingDeliveryProduct = {
  id: number;
  name: string;
  sku: string;
  unit: string | null;
  catalogOnly: boolean;
  inventoryArea: PurchasingInventoryArea;
  categoryId: number;
  subCategoryId: number;
  stocks: Array<{ branch: string; onHand: number; reserved: number }>;
};

export type PurchasingDeliveryItemReference = {
  productId: number;
  sourceBranch: string;
};

export type PurchasingDeliveryLineInput = PurchasingDeliveryItemReference & {
  sourceInventoryArea: PurchasingInventoryArea;
  quantity: number;
  quantityUnit?: string;
};

export type PurchasingDeliveryLineParseResult =
  | { ok: true; value: PurchasingDeliveryLineInput[] }
  | { ok: false; error: string };

export function isPurchasingDeliveryMethod(value: unknown): value is PurchasingDeliveryMethod {
  return PURCHASING_DELIVERY_METHODS.some((method) => method.value === value);
}

export function isPurchasingDeliveryDestination(value: unknown): value is PurchasingDeliveryDestination {
  return typeof value === "string"
    && PURCHASING_DELIVERY_DESTINATIONS.some((destination) => destination === value);
}

export function isPurchasingDeliveryDriver(employee: { position: string | null; status: string | null }) {
  return employee.position === "Driver" && isActiveEmployeeStatus(employee.status);
}

export function isPendingPurchasingDeliveryDeletable(status: unknown) {
  return status === "PENDING";
}

export function isSelectablePurchasingDeliveryProduct(
  product: Pick<PurchasingDeliveryProduct, "catalogOnly" | "unit">,
  availableQuantity: number,
) {
  return !product.catalogOnly && Boolean(product.unit) && Number.isFinite(availableQuantity) && availableQuantity > 0;
}

export function getPendingPurchasingDeliveryReservationReleases(
  status: unknown,
  deliveryMethod: string,
  items: readonly { productId: number; sourceBranch: string; quantity: number }[],
  stocks: readonly (null | { id: number; productId: number; branch: string; reserved: number })[],
) {
  if (!isPendingPurchasingDeliveryDeletable(status)) return null;
  if (deliveryMethod === "DIRECT_SUPPLIER") return [];

  const releases = [];
  for (const item of items) {
    const stock = stocks.find((entry) => entry?.productId === item.productId && entry.branch === item.sourceBranch);
    if (!stock || stock.reserved < item.quantity) return null;
    releases.push({ stockId: stock.id, quantity: item.quantity });
  }
  return releases;
}

export function parsePurchasingDeliveryLines(value: unknown): PurchasingDeliveryLineParseResult {
  if (!Array.isArray(value) || !value.length) {
    return { ok: false, error: "Add at least one item" };
  }

  const lines: PurchasingDeliveryLineInput[] = [];
  for (const rawLine of value) {
    if (!rawLine || typeof rawLine !== "object" || Array.isArray(rawLine)) {
      return { ok: false, error: "Each delivery item requires a product, source, and positive quantity" };
    }

    const line = rawLine as Record<string, unknown>;
    const productId = Number(line.productId);
    const sourceBranch = typeof line.sourceBranch === "string" ? line.sourceBranch.trim() : "";
    const sourceInventoryArea = line.sourceInventoryArea;
    const quantity = Number(line.quantity);
    const quantityUnit = line.quantityUnit;

    if (sourceInventoryArea !== "STOCKROOM" && sourceInventoryArea !== "COMMISSARY") {
      return { ok: false, error: "Select a valid source inventory area" };
    }
    if (sourceBranch !== getPurchasingDeliverySourceBranch(sourceInventoryArea)) {
      return { ok: false, error: "Source location must match the selected inventory area" };
    }
    if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(quantity) || quantity < 1) {
      return { ok: false, error: "Each delivery item requires a product, source, and positive quantity" };
    }
    if (quantityUnit !== undefined && (typeof quantityUnit !== "string" || !isPurchasingQuantityUnit(quantityUnit))) {
      return { ok: false, error: "Select a valid delivery quantity unit" };
    }
    if (lines.some((existing) => existing.productId === productId && existing.sourceBranch === sourceBranch)) {
      return { ok: false, error: "Duplicate product lines are not allowed" };
    }
    lines.push({
      productId,
      sourceBranch,
      sourceInventoryArea,
      quantity,
      ...(typeof quantityUnit === "string" ? { quantityUnit } : {}),
    });
  }

  return { ok: true, value: lines };
}

export function convertPurchasingDeliveryLineToBaseUnits(
  line: PurchasingDeliveryLineInput,
  productUnit: string | null,
): PurchasingDeliveryLineInput | null {
  const quantity = convertPurchasingQuantityToBaseUnits(line.quantity, line.quantityUnit, productUnit);
  if (quantity === null) return null;
  return {
    productId: line.productId,
    sourceBranch: line.sourceBranch,
    sourceInventoryArea: line.sourceInventoryArea,
    quantity,
  };
}

export function parsePurchasingDeliveryDate(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export function getPurchasingDeliveryDateParts(date: Date) {
  if (Number.isNaN(date.getTime())) throw new RangeError("A valid date is required");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

export function getPurchasingDeliveryCounterDate(date: Date) {
  const { year, month, day } = getPurchasingDeliveryDateParts(date);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatPurchasingDeliveryNumber(
  date: Date,
  sequence: number,
  destination: PurchasingDeliveryDestination,
) {
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new RangeError("Delivery sequence must be a positive whole number");
  }
  const { year, month, day } = getPurchasingDeliveryDateParts(date);
  const mmddyy = `${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}${String(year).slice(-2)}`;
  return `${deliveryCodePrefixes[destination]}-${mmddyy}-${String(sequence).padStart(2, "0")}`;
}

export type PurchasingDeliveryReservationLine = PurchasingDeliveryItemReference & {
  quantity: number;
};

export function getPurchasingDeliveryReservationDeltas(
  currentItems: readonly PurchasingDeliveryReservationLine[],
  nextItems: readonly PurchasingDeliveryReservationLine[],
  currentMethodReservesStock: boolean,
  nextMethodReservesStock: boolean,
) {
  const quantities = new Map<string, { productId: number; sourceBranch: string; delta: number }>();
  const addItems = (items: readonly PurchasingDeliveryReservationLine[], sign: number, reservesStock: boolean) => {
    if (!reservesStock) return;
    for (const item of items) {
      const key = `${item.productId}:${item.sourceBranch}`;
      const entry = quantities.get(key) || { productId: item.productId, sourceBranch: item.sourceBranch, delta: 0 };
      entry.delta += item.quantity * sign;
      quantities.set(key, entry);
    }
  };

  addItems(currentItems, -1, currentMethodReservesStock);
  addItems(nextItems, 1, nextMethodReservesStock);
  return [...quantities.values()]
    .filter((entry) => entry.delta !== 0)
    .sort((left, right) => left.productId - right.productId || left.sourceBranch.localeCompare(right.sourceBranch));
}

export type PurchasingDeliveryDriverInput = {
  driverEmployeeId: number | null;
  courierDetails: string | null;
};

export type PurchasingDeliveryDriverInputResult =
  | { ok: true; value: PurchasingDeliveryDriverInput }
  | { ok: false; error: string };

export function parsePurchasingDeliveryDriverInput(
  method: PurchasingDeliveryMethod,
  rawEmployeeId: unknown,
  rawCourierDetails: unknown,
): PurchasingDeliveryDriverInputResult {
  if (rawCourierDetails !== undefined && rawCourierDetails !== null && typeof rawCourierDetails !== "string") {
    return { ok: false, error: "Enter a valid driver name" };
  }
  const courierDetails = typeof rawCourierDetails === "string" ? rawCourierDetails.trim() || null : null;
  const hasEmployeeId = rawEmployeeId !== undefined && rawEmployeeId !== null && rawEmployeeId !== "";

  if (method === "IN_HOUSE_DRIVER_MOTORCYCLE") {
    if (hasEmployeeId) {
      return { ok: false, error: "Motorcycle deliveries require a manually entered driver name" };
    }
    return { ok: true, value: { driverEmployeeId: null, courierDetails } };
  }

  if (courierDetails) {
    return { ok: false, error: "Select a Driver employee for Van or Car deliveries" };
  }
  if (!hasEmployeeId) {
    return { ok: true, value: { driverEmployeeId: null, courierDetails: null } };
  }

  const driverEmployeeId = Number(rawEmployeeId);
  if (!Number.isSafeInteger(driverEmployeeId) || driverEmployeeId < 1) {
    return { ok: false, error: "Select a valid Driver employee" };
  }
  return { ok: true, value: { driverEmployeeId, courierDetails: null } };
}

export function getPurchasingDeliverySourceBranch(inventoryArea: PurchasingInventoryArea) {
  return inventoryArea === "STOCKROOM" ? "Stockroom" : "Commissary";
}

export function getPurchasingDeliveryMethodLabel(method: string) {
  return deliveryMethodLabels[method] || method.replaceAll("_", " ");
}

export function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function filterPurchasingDeliveryProducts<T extends PurchasingDeliveryProduct>(
  products: readonly T[],
  filters: {
    inventoryArea: PurchasingInventoryArea | "";
    search: string;
    categoryId: string;
    subCategoryId: string;
    sourceBranch: string;
  },
): T[] {
  const search = filters.search.trim().toLowerCase();
  return products.filter((product) => {
    if (!filters.inventoryArea || product.inventoryArea !== filters.inventoryArea) return false;
    if (search && !product.name.toLowerCase().includes(search) && !product.sku.toLowerCase().includes(search)) return false;
    if (filters.categoryId && String(product.categoryId) !== filters.categoryId) return false;
    if (filters.subCategoryId && String(product.subCategoryId) !== filters.subCategoryId) return false;
    return true;
  });
}

export function hasDuplicatePurchasingDeliveryItem(
  items: readonly PurchasingDeliveryItemReference[],
  candidate: PurchasingDeliveryItemReference,
) {
  return items.some((item) => item.productId === candidate.productId && item.sourceBranch === candidate.sourceBranch);
}

export function getPurchasingDeliveryTotals(lines: readonly { quantity: string | number; quantityUnit?: string }[]) {
  return lines.reduce((totals, line) => {
    const quantity = Number(line.quantity);
    const baseQuantity = line.quantityUnit === "cases" ? quantity * PURCHASING_PIECES_PER_CASE : quantity;
    return {
      itemCount: totals.itemCount + 1,
      totalQuantity: totals.totalQuantity + (Number.isSafeInteger(baseQuantity) && baseQuantity > 0 ? baseQuantity : 0),
    };
  }, { itemCount: 0, totalQuantity: 0 });
}

export type PurchasingDeliveryReceiptEmployer = {
  name: string;
  branches: string | null;
  logo: string | null;
  longAddress: string | null;
  shortAddress: string | null;
};

export type PurchasingDeliveryReceiptBranding = {
  logoEmployerName: string;
  logo: string | null;
  address: string | null;
};

const purchasingDeliveryReceiptAddressBranchByDestination: Record<PurchasingDeliveryDestination, string> = {
  "Arya 1": "Arya 1",
  "Arya 2": "Arya 2",
  Greenhills: "Arya Greenhills",
  "Shangri-La": "Arya Shangri-La",
  Magnolia: "Arya Magnolia",
  Yasuo: "Yasuo",
};

function normalizedReceiptValue(value: string | null | undefined) {
  return value?.trim().toLocaleLowerCase("en-US") || "";
}

export function getPurchasingDeliveryReceiptAddressBranch(branch: string) {
  return isPurchasingDeliveryDestination(branch)
    ? purchasingDeliveryReceiptAddressBranchByDestination[branch]
    : branch;
}

export function getPurchasingDeliveryReceiptBranding(
  branch: string,
  employers: readonly PurchasingDeliveryReceiptEmployer[],
): PurchasingDeliveryReceiptBranding {
  const logoEmployerName = branch === "Yasuo" ? "Mizan Food OPC" : "Asiyeh OPC";
  const addressBranch = getPurchasingDeliveryReceiptAddressBranch(branch);
  const logoValues = new Set(
    employers
      .filter((employer) => normalizedReceiptValue(employer.name) === normalizedReceiptValue(logoEmployerName))
      .map((employer) => employer.logo?.trim() || "")
      .filter(Boolean),
  );
  const addressValues = new Set(
    employers
      .filter((employer) => normalizedReceiptValue(employer.branches) === normalizedReceiptValue(addressBranch))
      .map((employer) => employer.shortAddress?.trim() || "")
      .filter(Boolean),
  );

  return {
    logoEmployerName,
    logo: logoValues.size === 1 ? [...logoValues][0] : null,
    address: addressValues.size === 1 ? [...addressValues][0] : null,
  };
}

export const PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE = 25;

export function paginatePurchasingDeliveryReceiptItems<T>(items: readonly T[]): T[][] {
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE) {
    pages.push(items.slice(index, index + PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE));
  }
  return pages.length ? pages : [[]];
}
