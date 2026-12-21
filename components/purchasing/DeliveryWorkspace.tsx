"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { EyeIcon, PencilSquareIcon, PlusIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { useAutoDismissNotice } from "@/hooks/useAutoDismissNotice";
import {
  convertPurchasingQuantityToBaseUnits,
  formatPurchasingStockQuantity,
  PURCHASING_PIECES_PER_CASE,
} from "@/lib/purchasingProductInput";
import {
  filterPurchasingDeliveryProducts,
  getLocalDateInputValue,
  getPurchasingDeliverySourceBranch,
  getPurchasingDeliveryMethodLabel,
  getPurchasingDeliveryTotals,
  hasDuplicatePurchasingDeliveryItem,
  isPendingPurchasingDeliveryDeletable,
  isSelectablePurchasingDeliveryProduct,
  isPurchasingDeliveryMethod,
  PURCHASING_DELIVERY_DESTINATIONS,
  PURCHASING_DELIVERY_METHODS,
  paginatePurchasingDeliveryReceiptItems,
  PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE,
  type PurchasingInventoryArea,
} from "@/lib/purchasingDelivery";

type Product = {
  id: number;
  name: string;
  sku: string;
  unit: string | null;
  catalogOnly: boolean;
  inventoryArea: PurchasingInventoryArea;
  categoryId: number;
  subCategoryId: number;
  category: { name: string };
  subCategory: { name: string };
  stocks: Array<{ branch: string; onHand: number; reserved: number }>;
};
type DeliveryItem = { productId: number; sourceBranch: string; sourceInventoryArea: PurchasingInventoryArea; quantity: number; product: { id: number; name: string; sku: string; unit: string | null } };
type Delivery = {
  id: number;
  deliveryNumber: string;
  destinationBranch: string;
  deliveryMethod: string;
  courierDetails: string | null;
  scheduledDate: string;
  status: "PENDING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
  notes: string | null;
  createdAt: string;
  items: DeliveryItem[];
};
const deliveryStatusLabels: Record<Delivery["status"], string> = {
  PENDING: "Pending",
  IN_TRANSIT: "In Transit",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
type DeliveryLine = { productId: number; sourceInventoryArea: PurchasingInventoryArea; sourceBranch: string; quantity: string; quantityUnit: string };
type DeliveryDriver = { id: number; name: string };
type DriverDefaults = { driver: DeliveryDriver | null; motorcycleDriverName: string };
type DeliveryReceiptBranding = { logoEmployerName: string; logo: string; address: string };

function parseDeliveryDriver(value: unknown): DeliveryDriver | null {
  if (!value || typeof value !== "object") return null;
  const driver = value as { id?: unknown; name?: unknown };
  if (!Number.isSafeInteger(driver.id) || typeof driver.name !== "string") return null;
  return { id: Number(driver.id), name: driver.name };
}

function parseDeliveryReceiptBranding(value: unknown): DeliveryReceiptBranding | null {
  if (!value || typeof value !== "object") return null;
  const branding = value as { logoEmployerName?: unknown; logo?: unknown; address?: unknown };
  if (
    typeof branding.logoEmployerName !== "string"
    || !branding.logoEmployerName.trim()
    || typeof branding.logo !== "string"
    || !branding.logo.trim()
    || typeof branding.address !== "string"
    || !branding.address.trim()
  ) return null;
  return {
    logoEmployerName: branding.logoEmployerName.trim(),
    logo: branding.logo.trim(),
    address: branding.address.trim(),
  };
}

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

function isDeliveryStatus(value: string): value is Delivery["status"] {
  return value === "PENDING" || value === "IN_TRANSIT" || value === "DELIVERED" || value === "CANCELLED";
}

function convertQuantityEntry(value: string, fromUnit: string, toUnit: string, productUnit: string | null): string {
  if (!value.trim()) return "";
  const baseQuantity = convertPurchasingQuantityToBaseUnits(Number(value), fromUnit, productUnit);
  if (baseQuantity === null) return "";
  if (toUnit === "cases") {
    return baseQuantity % PURCHASING_PIECES_PER_CASE === 0
      ? String(baseQuantity / PURCHASING_PIECES_PER_CASE)
      : "";
  }
  return String(baseQuantity);
}

export function DeliveryWorkspace() {
  const [products, setProducts] = useState<Product[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDelivery, setSavingDelivery] = useState(false);
  const saveInProgress = useRef(false);
  const deliveryReceiptRequest = useRef(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismissNotice(notice, () => setNotice(""));
  const [open, setOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState<Delivery | null>(null);
  const [viewingDelivery, setViewingDelivery] = useState<Delivery | null>(null);
  const [deliveryReceiptBranding, setDeliveryReceiptBranding] = useState<DeliveryReceiptBranding | null>(null);
  const [deliveryReceiptLoading, setDeliveryReceiptLoading] = useState(false);
  const [deliveryReceiptError, setDeliveryReceiptError] = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [destinationBranch, setDestinationBranch] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<string>("IN_HOUSE_DRIVER_VAN");
  const [driverName, setDriverName] = useState("");
  const [driverEmployeeId, setDriverEmployeeId] = useState("");
  const [preserveCurrentDriver, setPreserveCurrentDriver] = useState(false);
  const [assignedDrivers, setAssignedDrivers] = useState<DeliveryDriver[]>([]);
  const [defaultDriver, setDefaultDriver] = useState<DeliveryDriver | null>(null);
  const [defaultMotorcycleDriverName, setDefaultMotorcycleDriverName] = useState("");
  const [driverDefaultsLoading, setDriverDefaultsLoading] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DeliveryLine[]>([]);
  const [itemPickerOpen, setItemPickerOpen] = useState(false);
  const [itemSourceArea, setItemSourceArea] = useState<PurchasingInventoryArea | "">("");
  const [itemSearch, setItemSearch] = useState("");
  const [itemProductId, setItemProductId] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [itemQuantityUnit, setItemQuantityUnit] = useState("pcs");
  const [itemPickerError, setItemPickerError] = useState("");
  const itemSourceBranch = itemSourceArea ? getPurchasingDeliverySourceBranch(itemSourceArea) : "";

  async function fetchDriverDefaults() {
    const response = await fetch("/api/purchasing/drivers");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load drivers");
    const rawDefaults = data.defaults && typeof data.defaults === "object"
      ? data.defaults as { driver?: unknown; motorcycleDriverName?: unknown }
      : {};
    const defaults: DriverDefaults = {
      driver: parseDeliveryDriver(rawDefaults.driver),
      motorcycleDriverName: typeof rawDefaults.motorcycleDriverName === "string" ? rawDefaults.motorcycleDriverName : "",
    };
    const drivers: DeliveryDriver[] = Array.isArray(data.drivers)
      ? data.drivers.map((driver: unknown) => parseDeliveryDriver(driver)).filter((driver: DeliveryDriver | null): driver is DeliveryDriver => Boolean(driver))
      : [];
    const availableDrivers = defaults.driver
      ? [defaults.driver, ...drivers.filter((driver) => driver.id !== defaults.driver?.id)]
      : drivers;
    setDefaultDriver(defaults.driver);
    setDefaultMotorcycleDriverName(defaults.motorcycleDriverName);
    return { defaults, drivers: availableDrivers };
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/purchasing?inventoryArea=ALL");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load deliveries");
      setProducts(Array.isArray(data.products) ? data.products : []);
      setDeliveries(Array.isArray(data.deliveries) ? data.deliveries : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load deliveries");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const response = await fetch("/api/purchasing?inventoryArea=ALL");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load deliveries");
        if (!active) return;
        setProducts(Array.isArray(data.products) ? data.products : []);
        setDeliveries(Array.isArray(data.deliveries) ? data.deliveries : []);
        setLoading(false);
      } catch (loadError) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Unable to load deliveries");
        setLoading(false);
      }
    }
    void loadInitial();
    return () => { active = false; };
  }, []);

  async function openDeliveryDetails(delivery: Delivery) {
    const requestId = ++deliveryReceiptRequest.current;
    setViewingDelivery(delivery);
    setDeliveryReceiptBranding(null);
    setDeliveryReceiptError("");
    setDeliveryReceiptLoading(true);
    try {
      const response = await fetch(`/api/purchasing/delivery-receipt?branch=${encodeURIComponent(delivery.destinationBranch)}`);
      const data: unknown = await response.json();
      const result = data && typeof data === "object"
        ? data as { error?: unknown; branding?: unknown }
        : {};
      if (!response.ok) {
        throw new Error(typeof result.error === "string" ? result.error : "Unable to load receipt branding");
      }
      const branding = parseDeliveryReceiptBranding(result.branding);
      if (!branding) throw new Error("The receipt branding response was incomplete");
      if (requestId !== deliveryReceiptRequest.current) return;
      setDeliveryReceiptBranding(branding);
    } catch (brandingError) {
      if (requestId !== deliveryReceiptRequest.current) return;
      setDeliveryReceiptError(brandingError instanceof Error ? brandingError.message : "Unable to load receipt branding");
    } finally {
      if (requestId === deliveryReceiptRequest.current) setDeliveryReceiptLoading(false);
    }
  }

  function closeDeliveryDetails() {
    deliveryReceiptRequest.current += 1;
    setViewingDelivery(null);
    setDeliveryReceiptBranding(null);
    setDeliveryReceiptError("");
    setDeliveryReceiptLoading(false);
  }

  function available(product: Product | undefined, branch: string) {
    if (!product) return 0;
    const stock = product.stocks.find((item) => item.branch === branch);
    if (!stock) return 0;
    const currentReservation = editingDelivery && editingDelivery.deliveryMethod !== "DIRECT_SUPPLIER"
      ? editingDelivery.items.find((item) => item.productId === product.id && item.sourceBranch === branch)?.quantity || 0
      : 0;
    return Math.max(0, stock.onHand - stock.reserved + currentReservation);
  }

  async function openNewDelivery() {
    setEditingDelivery(null);
    setDestinationBranch("");
    setDeliveryMethod("IN_HOUSE_DRIVER_VAN");
    setDriverName("");
    setDriverEmployeeId("");
    setPreserveCurrentDriver(false);
    setAssignedDrivers([]);
    setScheduledDate(getLocalDateInputValue(new Date()));
    setNotes("");
    setLines([]);
    setItemPickerOpen(false);
    setItemSourceArea("");
    setItemSearch("");
    setItemProductId("");
    setItemQuantity("1");
    setItemQuantityUnit("pcs");
    setError("");
    setNotice("");
    setOpen(true);
    setDriverDefaultsLoading(true);
    try {
      const { defaults, drivers } = await fetchDriverDefaults();
      setAssignedDrivers(drivers);
      setDriverEmployeeId(defaults.driver ? String(defaults.driver.id) : "");
      setDriverName(defaults.motorcycleDriverName);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load driver defaults");
    } finally {
      setDriverDefaultsLoading(false);
    }
  }

  async function openEditDelivery(delivery: Delivery) {
    setEditingDelivery(delivery);
    setDestinationBranch(delivery.destinationBranch);
    setDeliveryMethod(delivery.deliveryMethod);
    setDriverName(delivery.courierDetails || "");
    const keepSavedDriver = isPurchasingDeliveryMethod(delivery.deliveryMethod)
      && delivery.deliveryMethod !== "IN_HOUSE_DRIVER_MOTORCYCLE"
      && Boolean(delivery.courierDetails);
    setDriverEmployeeId(keepSavedDriver ? "__saved__" : "");
    setPreserveCurrentDriver(keepSavedDriver);
    setAssignedDrivers([]);
    setScheduledDate(delivery.scheduledDate.slice(0, 10));
    setNotes(delivery.notes || "");
    setLines(delivery.items.map((item) => ({
      productId: item.productId,
      sourceInventoryArea: item.sourceInventoryArea,
      sourceBranch: item.sourceBranch,
      quantity: String(item.quantity),
      quantityUnit: item.product.unit || "pcs",
    })));
    setItemPickerOpen(false);
    setItemSourceArea(delivery.items[0]?.sourceInventoryArea || "");
    setItemSearch("");
    setItemProductId("");
    setItemQuantity("1");
    setError("");
    setNotice("");
    setOpen(true);
    setDriverDefaultsLoading(true);
    try {
      const { drivers } = await fetchDriverDefaults();
      setAssignedDrivers(drivers);
      if (keepSavedDriver) {
        const matchingDrivers = drivers.filter((driver) => driver.name === delivery.courierDetails);
        if (matchingDrivers.length === 1) {
          setDriverEmployeeId(String(matchingDrivers[0].id));
          setPreserveCurrentDriver(false);
        }
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load drivers");
    } finally {
      setDriverDefaultsLoading(false);
    }
  }

  function closeNewDelivery() {
    setOpen(false);
    setEditingDelivery(null);
    setItemPickerOpen(false);
  }

  function changeDeliveryMethod(value: string) {
    if (!isPurchasingDeliveryMethod(value)) return;
    setDeliveryMethod(value);
    if (value === "IN_HOUSE_DRIVER_MOTORCYCLE") {
      setDriverName(defaultMotorcycleDriverName);
      setDriverEmployeeId("");
      setPreserveCurrentDriver(false);
    } else {
      setDriverName("");
      setDriverEmployeeId(defaultDriver ? String(defaultDriver.id) : "");
      setPreserveCurrentDriver(false);
    }
  }

  function openItemPicker() {
    setItemSearch("");
    setItemProductId("");
    setItemQuantity("1");
    setItemQuantityUnit("pcs");
    setItemPickerError("");
    setItemPickerOpen(true);
  }

  function addDeliveryItem(event: FormEvent) {
    event.preventDefault();
    const productId = Number(itemProductId);
    const quantity = Number(itemQuantity);
    const sourceBranch = itemSourceBranch;
    const candidate = { productId, sourceBranch };
    const selectedProduct = products.find((product) => product.id === productId);
    if (!selectedProduct || selectedProduct.catalogOnly || !selectedProduct.unit || !itemSourceArea || selectedProduct.inventoryArea !== itemSourceArea || !sourceBranch) {
      setItemPickerError("Select an eligible item from the selected source area.");
      return;
    }
    const quantityUnit = selectedProduct.unit === "pcs" ? itemQuantityUnit : selectedProduct.unit;
    const quantityInBaseUnits = convertPurchasingQuantityToBaseUnits(quantity, quantityUnit, selectedProduct.unit);
    if (quantityInBaseUnits === null || quantityInBaseUnits < 1) {
      setItemPickerError("Enter a whole-number quantity greater than zero.");
      return;
    }
    if (quantityInBaseUnits > available(selectedProduct, sourceBranch)) {
      setItemPickerError("The selected source area does not have enough available stock.");
      return;
    }
    if (sourceBranch === destinationBranch) {
      setItemPickerError("Source and destination must be different.");
      return;
    }
    if (hasDuplicatePurchasingDeliveryItem(lines, candidate)) {
      setItemPickerError("This product from this source location is already on the delivery.");
      return;
    }

    setLines((current) => [...current, {
      productId,
      sourceInventoryArea: itemSourceArea,
      sourceBranch,
      quantity: String(quantity),
      quantityUnit,
    }]);
    setItemPickerError("");
    setItemPickerOpen(false);
  }

  function changeLineQuantityUnit(lineKey: string, quantityUnit: string) {
    setLines((current) => current.map((line) => {
      if (`${line.productId}:${line.sourceBranch}` !== lineKey) return line;
      const product = products.find((item) => item.id === line.productId);
      return {
        ...line,
        quantity: convertQuantityEntry(line.quantity, line.quantityUnit, quantityUnit, product?.unit || null),
        quantityUnit,
      };
    }));
  }

  function changePickerQuantityUnit(quantityUnit: string) {
    setItemQuantity(convertQuantityEntry(
      itemQuantity,
      itemQuantityUnit,
      quantityUnit,
      selectedPickerProduct?.unit || null,
    ));
    setItemQuantityUnit(quantityUnit);
    setItemPickerError("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saveInProgress.current) return;
    setError("");
    setNotice("");
    if (!lines.length) {
      setError("Add at least one item to the delivery.");
      return;
    }
    saveInProgress.current = true;
    setSavingDelivery(true);
    try {
      const keepSavedDriver = Boolean(editingDelivery && preserveCurrentDriver && driverEmployeeId === "__saved__");
      const payload = {
        destinationBranch,
        deliveryMethod,
        driverEmployeeId: deliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE" || keepSavedDriver || !isPurchasingDeliveryMethod(deliveryMethod)
          ? null
          : driverEmployeeId ? Number(driverEmployeeId) : null,
        courierDetails: deliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE"
          ? driverName
          : keepSavedDriver
            ? editingDelivery?.courierDetails || null
            : isPurchasingDeliveryMethod(deliveryMethod) ? null : driverName,
        scheduledDate,
        notes,
        items: lines.map((line) => ({ ...line, quantity: Number(line.quantity) })),
        ...(editingDelivery ? { preserveCurrentDriver: keepSavedDriver } : {}),
      };
      const response = await fetch(
        editingDelivery ? `/api/purchasing/deliveries/${editingDelivery.id}` : "/api/purchasing/deliveries",
        {
        method: editingDelivery ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || (editingDelivery ? "Unable to update delivery" : "Unable to create delivery"));
      const savedNumber = data.delivery?.deliveryNumber;
      if (deliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE" && driverName.trim()) {
        setDefaultMotorcycleDriverName(driverName.trim());
      }
      setOpen(false);
      setEditingDelivery(null);
      setNotice(editingDelivery
        ? `Delivery ${savedNumber || editingDelivery.deliveryNumber} updated.`
        : `Delivery ${savedNumber || ""} created.`);
      setLines([]);
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error
        ? saveError.message
        : editingDelivery ? "Unable to update delivery" : "Unable to create delivery");
    } finally {
      saveInProgress.current = false;
      setSavingDelivery(false);
    }
  }

  async function updateStatus(delivery: Delivery, status: Delivery["status"]) {
    if (!window.confirm(
      `Change delivery ${delivery.deliveryNumber} status from ${deliveryStatusLabels[delivery.status]} to ${deliveryStatusLabels[status]}?`,
    )) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/purchasing/deliveries/${delivery.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update delivery");
      setNotice("Delivery status updated.");
      await load();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update delivery");
    }
  }

  async function deleteDelivery(delivery: Delivery) {
    if (!isPendingPurchasingDeliveryDeletable(delivery.status)) return;
    if (!window.confirm(`Delete Pending delivery ${delivery.deliveryNumber}?`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/purchasing/deliveries/${delivery.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete delivery");
      setNotice(`Delivery ${delivery.deliveryNumber} deleted.`);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete delivery");
    }
  }

  const filtered = deliveries.filter((delivery) => {
    if (statusFilter && delivery.status !== statusFilter) return false;
    return true;
  });
  const filteredPickerProducts = filterPurchasingDeliveryProducts(products, {
    inventoryArea: itemSourceArea,
    search: itemSearch,
    categoryId: "",
    subCategoryId: "",
    sourceBranch: itemSourceBranch,
  });
  const selectedPickerProduct = filteredPickerProducts.find((product) => String(product.id) === itemProductId);
  const pickerAvailable = available(selectedPickerProduct, itemSourceBranch);
  const canSelectPickerProduct = Boolean(selectedPickerProduct && isSelectablePurchasingDeliveryProduct(selectedPickerProduct, pickerAvailable));
  const pickerQuantity = Number(itemQuantity);
  const pickerQuantityUnit = selectedPickerProduct?.unit === "pcs" ? itemQuantityUnit : selectedPickerProduct?.unit;
  const pickerQuantityInBaseUnits = selectedPickerProduct
    ? convertPurchasingQuantityToBaseUnits(pickerQuantity, pickerQuantityUnit, selectedPickerProduct.unit)
    : null;
  const pickerDuplicate = selectedPickerProduct && hasDuplicatePurchasingDeliveryItem(lines, {
    productId: selectedPickerProduct.id,
    sourceBranch: itemSourceBranch,
  });
  const canAddPickerItem = Boolean(
    selectedPickerProduct
    && !selectedPickerProduct.catalogOnly
    && Boolean(selectedPickerProduct.unit)
    && itemSourceArea
    && itemSourceBranch
    && Number.isInteger(pickerQuantity)
    && pickerQuantity > 0
    && pickerQuantityInBaseUnits !== null
    && pickerQuantityInBaseUnits <= pickerAvailable
    && !pickerDuplicate
    && itemSourceBranch !== destinationBranch,
  );
  const deliveryTotals = getPurchasingDeliveryTotals(lines);

  return (
    <div className="mt-5">
      {error && !open && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Delivery status" className="flex flex-wrap gap-2">
          {[["PENDING", "Pending"], ["IN_TRANSIT", "In Transit"], ["DELIVERED", "Delivered"], ["CANCELLED", "Cancelled"]].map(([status, label]) => (
            <button key={status} type="button" role="tab" aria-selected={statusFilter === status} onClick={() => setStatusFilter(status)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${statusFilter === status ? "bg-blue-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>{label}</button>
          ))}
        </div>
        <button type="button" onClick={openNewDelivery} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white"><PlusIcon className="h-4 w-4" />New Delivery</button>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading deliveries...</div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Delivery</th><th className="px-4 py-3">Branch</th><th className="px-4 py-3">Scheduled Date</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Driver</th><th className="px-4 py-3">Items / Qty</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((delivery) => (
                  <tr key={delivery.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{delivery.deliveryNumber}</td>
                    <td className="px-4 py-3">{delivery.destinationBranch}</td>
                    <td className="px-4 py-3">{new Date(delivery.scheduledDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{getPurchasingDeliveryMethodLabel(delivery.deliveryMethod)}</td>
                    <td className="px-4 py-3">{delivery.courierDetails || "No driver assigned"}</td>
                    <td className="px-4 py-3">{delivery.items.length} / {delivery.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                    <td className="px-4 py-3"><select value={delivery.status} onChange={(event) => {
                      const nextStatus = event.currentTarget.value;
                      if (isDeliveryStatus(nextStatus)) void updateStatus(delivery, nextStatus);
                    }} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold"><option value="PENDING">Pending</option><option value="IN_TRANSIT">In Transit</option><option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option></select></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => void openDeliveryDetails(delivery)} aria-label={`View delivery ${delivery.deliveryNumber}`} title="View delivery" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700">
                          <EyeIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => void openEditDelivery(delivery)} disabled={delivery.status !== "PENDING"} aria-label={`Edit delivery ${delivery.deliveryNumber}`} title={delivery.status === "PENDING" ? "Edit delivery" : "Only Pending deliveries can be edited"} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-not-allowed disabled:opacity-40">
                          <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => void deleteDelivery(delivery)} disabled={!isPendingPurchasingDeliveryDeletable(delivery.status)} aria-label={`Delete delivery ${delivery.deliveryNumber}`} title={delivery.status === "PENDING" ? "Delete delivery" : "Only Pending deliveries can be deleted"} className="rounded-lg p-2 text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-40">
                          <TrashIcon className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No {statusFilter.toLowerCase().replaceAll("_", " ")} deliveries.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="new-delivery-title" className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <form onSubmit={save}>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><div><h2 id="new-delivery-title" className="text-lg font-semibold">{editingDelivery ? "Edit Delivery" : "New Delivery"}</h2>{editingDelivery && <p className="mt-1 text-xs font-medium text-slate-500">{editingDelivery.deliveryNumber}</p>}</div><button type="button" onClick={closeNewDelivery} aria-label="Close" disabled={savingDelivery}><XMarkIcon className="h-5 w-5" /></button></div>
              {error && <div role="alert" className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700">Destination Branch *<select required value={destinationBranch} onChange={(event) => setDestinationBranch(event.target.value)} className={fieldClass}><option value="">Select branch</option>{PURCHASING_DELIVERY_DESTINATIONS.map((branch) => <option key={branch} value={branch}>{branch}</option>)}</select></label>
                <label className="text-sm font-semibold text-slate-700">Delivery Method *<select required disabled={driverDefaultsLoading} value={deliveryMethod} onChange={(event) => changeDeliveryMethod(event.target.value)} className={fieldClass}>{PURCHASING_DELIVERY_METHODS.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}{editingDelivery && !isPurchasingDeliveryMethod(editingDelivery.deliveryMethod) && <option value={editingDelivery.deliveryMethod}>{getPurchasingDeliveryMethodLabel(editingDelivery.deliveryMethod)} (existing)</option>}</select></label>
                {deliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE" ? (
                  <label className="block text-sm font-semibold text-slate-700">Driver Name<input disabled={driverDefaultsLoading} value={driverName} onChange={(event) => setDriverName(event.target.value)} className={`${fieldClass} h-[38px]`} placeholder="Enter driver name" /></label>
                ) : isPurchasingDeliveryMethod(deliveryMethod) ? (
                  <div className="min-w-0">
                    <label htmlFor="delivery-driver" className="block text-sm font-semibold text-slate-700">Driver Name</label>
                    <select id="delivery-driver" disabled={driverDefaultsLoading} value={driverEmployeeId} onChange={(event) => { setDriverEmployeeId(event.target.value); setPreserveCurrentDriver(event.target.value === "__saved__"); }} className={`${fieldClass} h-[38px]`}>
                      <option value="">No driver assigned yet</option>
                      {editingDelivery?.courierDetails && editingDelivery.deliveryMethod === deliveryMethod && deliveryMethod !== "IN_HOUSE_DRIVER_MOTORCYCLE" && <option value="__saved__">{editingDelivery.courierDetails} (saved assignment)</option>}
                      {assignedDrivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
                    </select>
                  </div>
                ) : <label className="block text-sm font-semibold text-slate-700">Driver Name<input value={driverName} onChange={(event) => setDriverName(event.target.value)} className={`${fieldClass} h-[38px]`} placeholder="Enter driver name" /></label>}
                <label className="block text-sm font-semibold text-slate-700">Scheduled Date *<input required type="date" value={scheduledDate} onChange={(event) => setScheduledDate(event.target.value)} className={`${fieldClass} h-[38px]`} /></label>
                <label className="text-sm font-semibold text-slate-700 md:col-span-2">Delivery Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} className={fieldClass} rows={2} /></label>
                <section aria-label="Delivery items" className="md:col-span-2">
                  <div className="mb-2 flex flex-wrap items-end gap-3">
                    <label className="block min-w-52 text-sm font-semibold text-slate-700">Source Selector *
                      <select required disabled={savingDelivery} value={itemSourceArea} onChange={(event) => {
                        const area = event.target.value === "STOCKROOM" || event.target.value === "COMMISSARY" ? event.target.value : "";
                        setItemSourceArea(area);
                        setItemSearch("");
                        setItemProductId("");
                        setItemQuantity("1");
                        setItemQuantityUnit("pcs");
                        setItemPickerError("");
                      }} className={fieldClass}>
                        <option value="">Select Stockroom or Commissary</option>
                        <option value="STOCKROOM">Stockroom</option>
                        <option value="COMMISSARY">Commissary</option>
                      </select>
                    </label>
                    <button type="button" onClick={openItemPicker} disabled={savingDelivery || !itemSourceArea} className="inline-flex items-center gap-1 rounded-lg border border-blue-700 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"><PlusIcon className="h-4 w-4" aria-hidden="true" />Add Item</button>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table aria-label="Delivery items" className="w-full min-w-[640px] text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th scope="col" className="px-4 py-3">Description</th><th scope="col" className="px-4 py-3">Available</th><th scope="col" className="px-4 py-3">Quantity</th><th scope="col" className="px-2 py-3"><span className="sr-only">Actions</span></th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {lines.map((line) => {
                          const product = products.find((item) => item.id === line.productId);
                          const key = `${line.productId}:${line.sourceBranch}`;
                          return (
                            <tr key={key}>
                              <td className="px-4 py-3"><p className="font-semibold text-slate-900">{product?.name || "Product unavailable"}</p><p className="text-xs text-slate-600">{product ? `${product.sku} · ` : ""}{line.sourceInventoryArea === "STOCKROOM" ? "Stockroom" : "Commissary"} source</p></td>
                              <td className="px-4 py-3">{product ? formatPurchasingStockQuantity(available(product, line.sourceBranch), product.unit) : "Unavailable"}</td>
                              <td className="px-4 py-3"><label className="sr-only" htmlFor={`delivery-quantity-${key}`}>Quantity for {product?.name || "item"}</label><div className="flex items-start gap-1"><input id={`delivery-quantity-${key}`} required type="number" min="1" max={product ? Math.floor(available(product, line.sourceBranch) / (line.quantityUnit === "cases" ? PURCHASING_PIECES_PER_CASE : 1)) : undefined} step="1" value={line.quantity} onChange={(event) => setLines((current) => current.map((item) => `${item.productId}:${item.sourceBranch}` === key ? { ...item, quantity: event.target.value } : item))} className={`${fieldClass} mt-0 max-w-36`} />{product?.unit === "pcs" ? <select aria-label={`Quantity unit for ${product.name}`} value={line.quantityUnit} onChange={(event) => changeLineQuantityUnit(key, event.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm"><option value="pcs">pcs</option><option value="cases">cases</option></select> : <span className="pt-2 text-sm text-slate-600">{product?.unit || ""}</span>}</div></td>
                              <td className="px-2 py-3"><button type="button" onClick={() => setLines((current) => current.filter((item) => `${item.productId}:${item.sourceBranch}` !== key))} className="rounded-lg p-2 text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600" aria-label={`Remove ${product?.name || "item"} from delivery`}><XMarkIcon className="h-4 w-4" /></button></td>
                            </tr>
                          );
                        })}
                        {!lines.length && <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-600">No items added. Select Add Item to choose products from Stockroom or Commissary.</td></tr>}
                      </tbody>
                      <tfoot className="border-t border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700"><tr><td colSpan={4} className="px-4 py-3">Total Items: {deliveryTotals.itemCount} <span className="mx-2 text-slate-400">|</span> Total Quantity: {deliveryTotals.totalQuantity}</td></tr></tfoot>
                    </table>
                  </div>
                </section>
              </div>
              <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4"><button type="button" onClick={closeNewDelivery} disabled={savingDelivery} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60">Cancel</button><button type="submit" disabled={!lines.length || savingDelivery} aria-busy={savingDelivery} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{savingDelivery ? "Saving..." : editingDelivery ? "Save Changes" : "Save Delivery"}</button></div>
            </form>
          </div>
        </div>
      )}
      {viewingDelivery && (
        <div id="delivery-print-overlay" className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/50 p-4">
          <div id="delivery-print-sheet" role="dialog" aria-modal="true" aria-labelledby="delivery-view-title" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="delivery-print-sheet-header flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="delivery-view-title" className="text-lg font-semibold">Delivery Details</h2>
                <p className="mt-1 text-xs font-medium text-slate-500">{viewingDelivery.deliveryNumber}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} disabled={!deliveryReceiptBranding || deliveryReceiptLoading} aria-busy={deliveryReceiptLoading} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">Print Preview</button>
                <button type="button" onClick={closeDeliveryDetails} aria-label="Close delivery details" className="rounded-lg p-2 hover:bg-slate-100"><XMarkIcon className="h-5 w-5" /></button>
              </div>
            </div>
            <div className="delivery-print-content p-5 text-sm text-slate-900">
              {deliveryReceiptLoading && <p role="status" className="delivery-print-screen-status">Loading branch logo and address...</p>}
              {deliveryReceiptError && <p role="alert" className="delivery-print-screen-status rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{deliveryReceiptError}</p>}
              {deliveryReceiptBranding && paginatePurchasingDeliveryReceiptItems(viewingDelivery.items).map((pageItems, pageIndex, pages) => (
                <section key={pageIndex} className="delivery-print-page flex flex-col gap-5">
                  <header className="delivery-print-branding flex items-start justify-between gap-4">
                    <Image src={deliveryReceiptBranding.logo} alt={`${deliveryReceiptBranding.logoEmployerName} logo`} width={288} height={108} unoptimized onError={() => { setDeliveryReceiptError("The selected employer logo could not be loaded."); setDeliveryReceiptBranding(null); }} className="delivery-print-logo h-20 max-w-60 object-contain object-left" />
                    <address className="delivery-print-address self-start text-right text-xs not-italic text-slate-700"><span className="delivery-print-label block">Address</span><span className="delivery-print-address-value">{deliveryReceiptBranding.address}</span></address>
                  </header>
                  {pageIndex === 0 && <h1 className="delivery-print-form-title -mb-4 text-2xl font-bold">Delivery Form</h1>}
                  <div className="delivery-print-metadata grid grid-cols-1 rounded-lg border border-slate-300 sm:grid-cols-2">
                    <div className="border-b border-slate-300 p-2 sm:border-r"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Branch</p><p className="delivery-print-value mt-1 font-medium">{viewingDelivery.destinationBranch}</p></div>
                    <div className="border-b border-slate-300 p-2"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Driver</p><p className="delivery-print-value mt-1 font-medium">{viewingDelivery.courierDetails || "No driver assigned yet"}</p></div>
                    <div className="border-b border-slate-300 p-2 sm:border-r"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Delivery Date</p><p className="delivery-print-value mt-1 font-medium">{new Date(viewingDelivery.scheduledDate).toLocaleDateString()}</p></div>
                    <div className="border-b border-slate-300 p-2"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Delivery Method</p><p className="delivery-print-value mt-1 font-medium">{getPurchasingDeliveryMethodLabel(viewingDelivery.deliveryMethod)}</p></div>
                    <div className="delivery-print-code border-b border-slate-300 p-2 sm:border-b-0 sm:border-r"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Delivery Code</p><p className="delivery-print-value mt-1 font-medium">{viewingDelivery.deliveryNumber}</p></div>
                    <div className="delivery-print-date-received p-2"><p className="delivery-print-label text-xs font-semibold uppercase tracking-wide text-slate-500">Date Received</p><p className="delivery-print-date-received-field mt-1 h-5 border-b border-slate-400"><span className="sr-only">Blank field for handwritten date received</span></p></div>
                  </div>
                  <div className="delivery-print-items overflow-x-auto rounded-lg border border-slate-300">
                    <table className="w-full min-w-[560px] text-left">
                      <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
                        <tr><th scope="col" className="px-2 py-3 text-center">No.</th><th scope="col" className="px-4 py-3">Description</th><th scope="col" className="px-4 py-3">SKU</th><th scope="col" className="px-4 py-3">Qty</th><th scope="col" className="px-4 py-3">Unit</th><th scope="col" className="px-4 py-3">Check</th></tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {pageItems.map((item, itemIndex) => (
                          <tr key={`${item.productId}:${item.sourceBranch}`}>
                            <th scope="row" className="px-2 py-3 text-center font-medium">{pageIndex * PURCHASING_DELIVERY_RECEIPT_ITEMS_PER_PAGE + itemIndex + 1}</th>
                            <td className="px-4 py-3">{item.product.name}</td>
                            <td className="break-all px-4 py-3">{item.product.sku}</td>
                            <td className="px-4 py-3">{item.quantity}</td>
                            <td className="px-4 py-3">{item.product.unit || ""}</td>
                            <td aria-label="Blank for handwritten check" className="h-12 px-4 py-3"><span className="sr-only">Blank for handwritten check</span></td>
                          </tr>
                        ))}
                        {!pageItems.length && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">No items recorded.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  {pageIndex === pages.length - 1 && (
                    <div className="delivery-print-final-footer">
                      <table className="delivery-print-totals w-full text-left">
                        <tfoot className="border-t-2 border-slate-400 bg-slate-100 font-semibold">
                          <tr>
                            <th scope="row" colSpan={3} className="px-4 py-3 text-left">Totals</th>
                            <td className="px-4 py-3">Qty: {viewingDelivery.items.reduce((total, item) => total + item.quantity, 0)}</td>
                            <td colSpan={2} />
                          </tr>
                        </tfoot>
                      </table>
                      <section aria-label="Delivery notes" className="delivery-print-notes-box mt-3 rounded-lg border border-slate-400 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Notes</p>
                        <p className="delivery-print-notes-text mt-1 min-h-16 whitespace-pre-wrap">{viewingDelivery.notes || ""}</p>
                      </section>
                    </div>
                  )}
                </section>
              ))}
            </div>
            <div className="delivery-print-actions flex justify-end border-t border-slate-200 px-5 py-4"><button type="button" onClick={closeDeliveryDetails} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Close</button></div>
          </div>
        </div>
      )}
      {itemPickerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={addDeliveryItem} role="dialog" aria-modal="true" aria-labelledby="delivery-item-picker-title" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 id="delivery-item-picker-title" className="text-lg font-semibold">Add Delivery Item</h2><button type="button" onClick={() => setItemPickerOpen(false)} aria-label="Close"><XMarkIcon className="h-5 w-5" /></button></div>
            <div className="space-y-4 p-5">
              <label htmlFor="delivery-item-search" className="block text-sm font-semibold text-slate-700">Search Item
                <input id="delivery-item-search" autoFocus value={itemSearch} onChange={(event) => { setItemSearch(event.target.value); setItemProductId(""); setItemPickerError(""); }} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} className={fieldClass} placeholder="Search by item name or SKU" />
              </label>
              {filteredPickerProducts.length ? (
                <>
                  <label htmlFor="delivery-item-listbox" className="sr-only">Matching items</label>
                  <select id="delivery-item-listbox" size={5} aria-label={`Items available from ${itemSourceArea}`} value={itemProductId} onChange={(event) => { setItemProductId(event.target.value); setItemQuantity("1"); setItemQuantityUnit("pcs"); setItemPickerError(""); }} className={`${fieldClass} h-auto min-h-0 overflow-y-auto py-1`}>
                    <option value="" disabled hidden>Select an item</option>
                    {filteredPickerProducts.map((product) => {
                      const quantity = available(product, itemSourceBranch);
                      return <option key={product.id} value={product.id} disabled={!isSelectablePurchasingDeliveryProduct(product, quantity)}>{product.name} - Available: {formatPurchasingStockQuantity(quantity, product.unit)}</option>;
                    })}
                  </select>
                </>
              ) : <p role="status" className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No items match your search in {itemSourceArea}.</p>}
              {selectedPickerProduct && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(9rem,1fr)]">
                  <p className="self-center text-sm text-slate-600">Available at {itemSourceBranch}: {formatPurchasingStockQuantity(pickerAvailable, selectedPickerProduct.unit)}</p>
                  <div><label htmlFor="delivery-item-quantity" className="text-sm font-semibold text-slate-700">Quantity *</label><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><input id="delivery-item-quantity" autoFocus required disabled={!canSelectPickerProduct} type="number" min="1" max={Math.floor(pickerAvailable / (itemQuantityUnit === "cases" ? PURCHASING_PIECES_PER_CASE : 1))} step="1" value={itemQuantity} onChange={(event) => { setItemQuantity(event.target.value); setItemPickerError(""); }} className={fieldClass} />{selectedPickerProduct.unit === "pcs" ? <select aria-label="Delivery quantity unit" value={itemQuantityUnit} onChange={(event) => changePickerQuantityUnit(event.target.value)} className={`${fieldClass} max-w-28`}><option value="pcs">pcs</option><option value="cases">cases</option></select> : <span className="mt-1.5 self-center px-2 text-sm text-slate-600">{selectedPickerProduct.unit}</span>}</div>{selectedPickerProduct.unit === "pcs" && <p className="mt-1 text-xs font-normal text-slate-600">1 case = {PURCHASING_PIECES_PER_CASE} pcs</p>}</div>
                </div>
              )}
              {pickerDuplicate && <p role="alert" className="text-sm text-amber-700">This product from this source location is already on the delivery.</p>}
              {destinationBranch && itemSourceBranch === destinationBranch && <p role="alert" className="text-sm text-amber-700">Source and destination locations must be different.</p>}
              {itemPickerError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{itemPickerError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4"><button type="button" onClick={() => setItemPickerOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button><button type="submit" disabled={!canAddPickerItem} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">Add Item</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
