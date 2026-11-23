"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { MagnifyingGlassIcon, PencilSquareIcon, PlusIcon, TrashIcon, TruckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { getPurchasingAggregateAvailableStock, getPurchasingAvailableStock, getPurchasingProductDeletionBlockReason, getPurchasingTotalOnHand } from "@/lib/purchasingInventory";
import { formatPurchasingStockQuantity, generatePurchasingSku, isPurchasingAssignedLocation, MAX_PURCHASING_QUANTITY, PURCHASING_ASSIGNED_LOCATIONS, PURCHASING_PIECES_PER_CASE, PURCHASING_UNITS, type PurchasingStockUpdateAction } from "@/lib/purchasingProductInput";
import { useAutoDismissNotice } from "@/components/useAutoDismissNotice";

type SubCategory = { id: number; categoryId: number; name: string; code: string | null; active: boolean };
type Category = { id: number; name: string; code: string | null; description: string | null; active: boolean; subCategories: SubCategory[] };
type Stock = { id: number; branch: string; onHand: number; reserved: number };
type Product = { id: number; sku: string; name: string; categoryId: number; subCategoryId: number; unit: string | null; catalogOnly: boolean; reorderLevel: number; unitCost: string | null; branch: string | null; category: Category; subCategory: SubCategory; stocks: Stock[]; _count?: { deliveryItems: number } };
type DeliveryItem = { id: number; productId: number; sourceBranch: string; quantity: number; product: Product };
type Delivery = { id: number; destinationBranch: string; deliveryMethod: string; courierDetails: string | null; scheduledDate: string; status: "PENDING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED"; notes: string | null; items: DeliveryItem[] };

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const reorderLevelHelp = "Positive available stock at or below this threshold is Low Stock; zero available stock is Out of Stock.";
function availableStock(product: Product, branch: string) {
  const stock = product.stocks.find((item) => item.branch === branch);
  return stock ? getPurchasingAvailableStock(stock.onHand, stock.reserved) : 0;
}

function stockStatus(product: Product, selectedBranch: string) {
  if (product.catalogOnly) return "CATALOG_ONLY";
  const quantity = selectedBranch ? availableStock(product, selectedBranch) : getPurchasingAggregateAvailableStock(product.stocks);
  if (quantity <= 0) return "OUT_OF_STOCK";
  if (quantity <= product.reorderLevel) return "LOW_STOCK";
  return "IN_STOCK";
}

function slugCode(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase();
}

function defaultAssignedLocation(inventoryArea: "STOCKROOM" | "COMMISSARY") {
  return inventoryArea === "STOCKROOM" ? "Stockroom" : "Commissary";
}

export function PurchasingWorkspace({ inventoryArea = "STOCKROOM", hideDeliveryWorkspace = false }: { inventoryArea?: "STOCKROOM" | "COMMISSARY"; hideDeliveryWorkspace?: boolean }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [allProductSkus, setAllProductSkus] = useState<string[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismissNotice(notice, () => setNotice(""));

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subCategoryFilter, setSubCategoryFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [productOpen, setProductOpen] = useState(false);
  const [productCategory, setProductCategory] = useState("");
  const [productSubCategory, setProductSubCategory] = useState("");
  const [productName, setProductName] = useState("");
  const [productSku, setProductSku] = useState("");
  const [generatedProductSku, setGeneratedProductSku] = useState("");
  const [initialQuantity, setInitialQuantity] = useState("0");
  const [initialQuantityUnit, setInitialQuantityUnit] = useState("pcs");
  const [productUnit, setProductUnit] = useState("pcs");
  const [reorderLevel, setReorderLevel] = useState("0");
  const [unitCost, setUnitCost] = useState("");
  const [productBranch, setProductBranch] = useState(defaultAssignedLocation(inventoryArea));

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editCategory, setEditCategory] = useState("");
  const [editSubCategory, setEditSubCategory] = useState("");
  const [editName, setEditName] = useState("");
  const [editSku, setEditSku] = useState("");
  const [editUnit, setEditUnit] = useState("");
  const [editBranch, setEditBranch] = useState("");
  const [editReorderLevel, setEditReorderLevel] = useState("0");
  const [editUnitCost, setEditUnitCost] = useState("");
  const [setupCatalogProduct, setSetupCatalogProduct] = useState(false);
  const [stockUpdateProduct, setStockUpdateProduct] = useState<Product | null>(null);
  const [stockUpdateMode, setStockUpdateMode] = useState<PurchasingStockUpdateAction["mode"]>("ADD");
  const [stockUpdateQuantity, setStockUpdateQuantity] = useState("");
  const [stockUpdateQuantityUnit, setStockUpdateQuantityUnit] = useState("pcs");
  const [stockUpdateError, setStockUpdateError] = useState("");
  const [stockUpdateSaving, setStockUpdateSaving] = useState(false);
  const [savingProductAction, setSavingProductAction] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [deleteProductError, setDeleteProductError] = useState("");
  const [deletingProduct, setDeletingProduct] = useState(false);

  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [destinationBranch, setDestinationBranch] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("IN_HOUSE_FLEET");
  const [courierDetails, setCourierDetails] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("PENDING");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [deliveryLines, setDeliveryLines] = useState<Array<{ productId: string; sourceBranch: string; quantity: string }>>([{ productId: "", sourceBranch: "", quantity: "1" }]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/purchasing?inventoryArea=${inventoryArea}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load purchasing data");
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setBranches(Array.isArray(data.branches) ? data.branches : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      setAllProductSkus(Array.isArray(data.allProductSkus) ? data.allProductSkus.filter((sku: unknown): sku is string => typeof sku === "string") : []);
      setDeliveries(Array.isArray(data.deliveries) ? data.deliveries : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load purchasing data");
    } finally {
      setLoading(false);
    }
  }, [inventoryArea]);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const response = await fetch(`/api/purchasing?inventoryArea=${inventoryArea}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load purchasing data");
        if (!active) return;
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        const nextBranches = Array.isArray(data.branches) ? data.branches : [];
        setBranches(nextBranches);
        setProducts(Array.isArray(data.products) ? data.products : []);
        setAllProductSkus(Array.isArray(data.allProductSkus) ? data.allProductSkus.filter((sku: unknown): sku is string => typeof sku === "string") : []);
        setDeliveries(Array.isArray(data.deliveries) ? data.deliveries : []);
        setProductBranch((current) => current || defaultAssignedLocation(inventoryArea));
        setLoading(false);
      } catch (loadError) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Unable to load purchasing data");
        setLoading(false);
      }
    }
    void loadInitial();
    return () => { active = false; };
  }, [inventoryArea]);

  const activeCategories = categories.filter((category) => category.active);
  const selectedCategory = activeCategories.find((category) => String(category.id) === categoryFilter);
  const productCategoryObject = activeCategories.find((category) => String(category.id) === productCategory);
  const editCategories = categories.filter((category) => category.active || category.id === editingProduct?.categoryId);
  const editCategoryObject = editCategories.find((category) => String(category.id) === editCategory);
  const editSubCategories = editCategoryObject?.subCategories.filter((item) => item.active || item.id === editingProduct?.subCategoryId) || [];
  const selectedBranchFilter = inventoryArea === "STOCKROOM" ? "" : branchFilter;
  const stockUpdateCurrent = stockUpdateProduct?.stocks.find((stock) => stock.branch === stockUpdateProduct.branch);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const needle = search.trim().toLowerCase();
    if (needle && !product.name.toLowerCase().includes(needle) && !product.sku.toLowerCase().includes(needle)) return false;
    if (categoryFilter && String(product.categoryId) !== categoryFilter) return false;
    if (subCategoryFilter && String(product.subCategoryId) !== subCategoryFilter) return false;
    if (selectedBranchFilter && !product.stocks.some((stock) => stock.branch === selectedBranchFilter)) return false;
    if (stockFilter && stockStatus(product, selectedBranchFilter) !== stockFilter) return false;
    return true;
  }), [products, search, categoryFilter, subCategoryFilter, selectedBranchFilter, stockFilter]);

  const managedProducts = products.filter((product) => !product.catalogOnly);
  const lowStockCount = managedProducts.filter((product) => stockStatus(product, "") === "LOW_STOCK").length;
  const outOfStockCount = managedProducts.filter((product) => stockStatus(product, "") === "OUT_OF_STOCK").length;
  const productDeleteBlockReason = productToDelete
    ? getPurchasingProductDeletionBlockReason(productToDelete.stocks, productToDelete._count?.deliveryItems ?? -1)
    : null;

  function generateSku(categoryId: string, subCategoryId: string) {
    const category = activeCategories.find((item) => String(item.id) === categoryId);
    const subCategory = category?.subCategories.find((item) => String(item.id) === subCategoryId);
    const prefix = category?.code || slugCode(category?.name || "");
    const suffix = subCategory?.code || slugCode(subCategory?.name || "");
    return generatePurchasingSku(prefix, suffix, allProductSkus);
  }

  function changeProductCategory(categoryId: string) {
    const hasManualSku = productSku !== "" && productSku !== generatedProductSku;
    setProductCategory(categoryId);
    setProductSubCategory("");
    if (!hasManualSku) {
      setProductSku("");
      setGeneratedProductSku("");
    }
  }

  function changeProductSubCategory(subCategoryId: string) {
    setProductSubCategory(subCategoryId);
    if (productSku !== "" && productSku !== generatedProductSku) return;
    const sku = generateSku(productCategory, subCategoryId);
    setProductSku(sku);
    setGeneratedProductSku(sku);
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/purchasing/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inventoryArea, name: productName, sku: productSku, categoryId: productCategory, subCategoryId: productSubCategory, quantity: initialQuantity, quantityUnit: productUnit === "pcs" ? initialQuantityUnit : productUnit, unit: productUnit, reorderLevel, unitCost, branch: productBranch }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save product");
      setProductOpen(false);
      setProductName(""); setProductSku(""); setGeneratedProductSku(""); setInitialQuantity("0"); setInitialQuantityUnit("pcs"); setReorderLevel("0"); setUnitCost("");
      setNotice("Product added.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product");
    }
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product);
    setEditCategory(String(product.categoryId));
    setEditSubCategory(String(product.subCategoryId));
    setEditName(product.name);
    setEditSku(product.sku);
    setEditUnit(product.unit || "");
    setEditBranch(product.branch || defaultAssignedLocation(inventoryArea));
    setEditReorderLevel(String(product.reorderLevel));
    setEditUnitCost(product.unitCost || "");
    setSetupCatalogProduct(false);
    setError("");
    setNotice("");
  }

  async function saveProductEdit(event: FormEvent) {
    event.preventDefault();
    if (!editingProduct) return;
    setSavingProductAction(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/purchasing/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          name: editName,
          sku: editSku,
          categoryId: editCategory,
          subCategoryId: editSubCategory,
          unit: editingProduct.catalogOnly && !setupCatalogProduct ? null : editUnit,
          branch: editingProduct.catalogOnly && !setupCatalogProduct ? null : editBranch,
          reorderLevel: editReorderLevel,
          unitCost: editUnitCost,
          setupAsManaged: setupCatalogProduct,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update product");
      setEditingProduct(null);
      setNotice(setupCatalogProduct ? "Product set up for stock and delivery." : "Product updated.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update product");
    } finally {
      setSavingProductAction(false);
    }
  }

  function openStockUpdate(product: Product) {
    setStockUpdateProduct(product);
    setStockUpdateMode("ADD");
    setStockUpdateQuantity("");
    setStockUpdateQuantityUnit(product.unit || "pcs");
    setStockUpdateError("");
  }

  async function saveStockUpdate(event: FormEvent) {
    event.preventDefault();
    if (!stockUpdateProduct) return;
    setStockUpdateSaving(true);
    setStockUpdateError("");
    setNotice("");
    try {
      const response = await fetch(`/api/purchasing/products/${stockUpdateProduct.id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: stockUpdateMode, quantity: stockUpdateQuantity, quantityUnit: stockUpdateQuantityUnit }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update stock");
      setStockUpdateProduct(null);
      setNotice(`Stock updated for ${stockUpdateProduct.name}.`);
      await load();
    } catch (saveError) {
      setStockUpdateError(saveError instanceof Error ? saveError.message : "Unable to update stock");
    } finally {
      setStockUpdateSaving(false);
    }
  }

  async function confirmProductDelete() {
    if (!productToDelete) return;
    const blockReason = getPurchasingProductDeletionBlockReason(
      productToDelete.stocks,
      productToDelete._count?.deliveryItems ?? -1,
    );
    if (blockReason) return;

    const product = productToDelete;
    setDeletingProduct(true);
    setDeleteProductError("");
    try {
      const response = await fetch(`/api/purchasing/products/${product.id}?inventoryArea=${inventoryArea}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete product");
      setProductToDelete(null);
      setNotice(`Deleted product "${product.name}".`);
      await load();
    } catch (deleteError) {
      setDeleteProductError(deleteError instanceof Error ? deleteError.message : "Unable to delete product");
    } finally {
      setDeletingProduct(false);
    }
  }

  async function saveDelivery(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/purchasing/deliveries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ destinationBranch, deliveryMethod, courierDetails, scheduledDate, status: deliveryStatus, notes: deliveryNotes, items: deliveryLines.map((line) => ({ ...line, productId: Number(line.productId), quantity: Number(line.quantity) })) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save delivery");
      setDeliveryOpen(false);
      setDestinationBranch(""); setCourierDetails(""); setScheduledDate(""); setDeliveryNotes("");
      setDeliveryLines([{ productId: "", sourceBranch: branches.includes("Warehouse") ? "Warehouse" : branches[0] || "", quantity: "1" }]);
      setNotice("Branch delivery saved.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save delivery");
    }
  }

  async function updateDeliveryStatus(deliveryId: number, status: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/purchasing/deliveries/${deliveryId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update delivery");
      setNotice("Delivery status updated.");
      await load();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update delivery");
    }
  }

  function openProduct() {
    const sku = categoryFilter && subCategoryFilter ? generateSku(categoryFilter, subCategoryFilter) : "";
    setProductCategory(categoryFilter);
    setProductSubCategory(subCategoryFilter);
    setProductSku(sku);
    setGeneratedProductSku(sku);
    setInitialQuantity("0");
    setInitialQuantityUnit("pcs");
    setProductBranch((current) => current || defaultAssignedLocation(inventoryArea));
    setProductOpen(true);
  }

  function openDelivery() {
    const firstSource = branches.includes("Warehouse") ? "Warehouse" : branches[0] || "";
    setDeliveryLines([{ productId: "", sourceBranch: firstSource, quantity: "1" }]);
    setDeliveryOpen(true);
  }

  return (
    <div className="mt-5">
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="mb-5 hidden grid-cols-1 gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Total Products", String(products.length), "text-blue-700"],
          ["Categories", String(categories.length), "text-violet-700"],
          ["Stock Alerts", String(lowStockCount + outOfStockCount), "text-amber-700"],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {!hideDeliveryWorkspace && <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => openDelivery()} className="rounded-lg border border-blue-700 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"><span className="inline-flex items-center gap-1.5"><TruckIcon className="h-4 w-4" />Branch Delivery</span></button>
      </div>}

      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex w-full items-center gap-2 sm:contents">
            <button type="button" onClick={openProduct} className="inline-flex h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800 sm:flex-none"><PlusIcon className="h-4 w-4" aria-hidden="true" />Add Product</button>
            <button type="button" onClick={() => setMobileFiltersOpen((open) => !open)} aria-label={mobileFiltersOpen ? "Hide filters" : "Show filters"} aria-expanded={mobileFiltersOpen} aria-controls="purchasing-mobile-filters" className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:hidden"><MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" /></button>
          </div>
          <div id="purchasing-mobile-filters" className={`${mobileFiltersOpen ? "flex" : "hidden"} w-full flex-col gap-3 sm:flex sm:w-auto sm:flex-1 sm:flex-row sm:flex-wrap`}>
            <input value={search} onChange={(event) => setSearch(event.target.value)} className={`${fieldClass.replace("mt-1.5 ", "")} min-w-[12rem] flex-[2_1_16rem]`} placeholder="Search name or SKU" />
            <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setSubCategoryFilter(""); }} className={`${fieldClass.replace("mt-1.5 ", "")} min-w-[8rem] flex-1`}><option value="">All categories</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
            <select value={subCategoryFilter} onChange={(event) => setSubCategoryFilter(event.target.value)} className={`${fieldClass.replace("mt-1.5 ", "")} min-w-[8rem] flex-1`}><option value="">All sub-categories</option>{selectedCategory?.subCategories.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            {inventoryArea === "COMMISSARY" && <select value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)} className={`${fieldClass.replace("mt-1.5 ", "")} min-w-[8rem] flex-1`}><option value="">All locations</option>{branches.map((branch) => <option key={branch}>{branch}</option>)}</select>}
            <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)} className={`${fieldClass.replace("mt-1.5 ", "")} min-w-[8rem] flex-1`}><option value="">All stock status</option><option value="IN_STOCK">In Stock</option><option value="LOW_STOCK">Low Stock</option><option value="OUT_OF_STOCK">Out of Stock</option></select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading inventory...</div> : (
          <div role="region" aria-label="Inventory product list" tabIndex={0} className="max-h-[34rem] overflow-auto overscroll-contain">
            <table className="w-full min-w-0 text-left text-sm sm:min-w-[900px]">
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{inventoryArea === "STOCKROOM" && <th className="hidden w-12 px-3 py-3 sm:table-cell"><span className="sr-only">Update stock</span></th>}<th className="px-4 py-3">Product</th><th className="hidden px-4 py-3 xl:table-cell">Category</th><th className="hidden px-4 py-3 sm:table-cell">{inventoryArea === "STOCKROOM" ? "Current Stock" : "Branch Stock"}</th><th className="hidden px-4 py-3 sm:table-cell">Reorder</th><th className="px-4 py-3">Status</th><th className="hidden px-4 py-3 sm:table-cell">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const status = stockStatus(product, selectedBranchFilter);
                  const canUpdateStock = !product.catalogOnly && Boolean(product.branch && isPurchasingAssignedLocation(product.branch));
                  return (
                    <tr key={product.id} className="h-[61px] hover:bg-slate-50">
                      {inventoryArea === "STOCKROOM" && <td className="hidden w-12 px-3 py-3 sm:table-cell">{canUpdateStock && <button type="button" onClick={() => openStockUpdate(product)} aria-label={`Add stock for ${product.name}`} title="Update stock" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-blue-200 text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><PlusIcon className="h-4 w-4" aria-hidden="true" /></button>}</td>}
                      <td className="px-4 py-3">{canUpdateStock ? <><button type="button" onClick={() => openStockUpdate(product)} aria-label={`Update stock for ${product.name}`} className="font-semibold text-left text-slate-900 underline-offset-2 hover:underline focus-visible:underline sm:hidden">{product.name}</button><p className="hidden font-semibold text-slate-900 sm:block">{product.name}</p></> : <p className="font-semibold text-slate-900">{product.name}</p>}<p className="text-xs text-slate-500">{product.sku}</p></td>
                      <td className="hidden px-4 py-3 xl:table-cell"><p>{product.category.name}</p><p className="text-xs text-slate-500">{product.subCategory.name}</p></td>
                      <td className="hidden px-4 py-3 sm:table-cell">{product.catalogOnly ? "Catalog only" : formatPurchasingStockQuantity(inventoryArea === "STOCKROOM" ? getPurchasingTotalOnHand(product.stocks) : selectedBranchFilter ? availableStock(product, selectedBranchFilter) : getPurchasingAggregateAvailableStock(product.stocks), product.unit)}</td>
                      <td className="hidden px-4 py-3 sm:table-cell">{product.catalogOnly ? "Not set" : `${product.reorderLevel} ${product.unit}`}</td>
                      <td className="px-2 py-3 sm:px-4"><span className={`rounded-full whitespace-nowrap px-1.5 py-1 text-[10px] font-bold sm:px-2 sm:text-xs ${status === "IN_STOCK" ? "bg-emerald-100 text-emerald-700" : status === "LOW_STOCK" ? "bg-amber-100 text-amber-700" : status === "CATALOG_ONLY" ? "bg-blue-100 text-blue-800" : "bg-red-100 text-red-700"}`}>{status === "CATALOG_ONLY" ? "CATALOG ONLY" : status.replaceAll("_", " ")}</span></td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <div className="flex items-center gap-1">
                          <button type="button" aria-label={`Edit ${product.name}`} title="Edit product" onClick={() => openEditProduct(product)} className="rounded-lg p-2 text-blue-700 hover:bg-blue-50 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                            <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button type="button" aria-label={`Delete ${product.name}`} title="Delete product" onClick={() => { setDeleteProductError(""); setProductToDelete(product); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
                            <TrashIcon className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!filteredProducts.length && <tr><td colSpan={2} className="px-4 py-10 text-center text-slate-500 sm:hidden">No products match the current filters.</td><td colSpan={inventoryArea === "STOCKROOM" ? 6 : 5} className="hidden px-4 py-10 text-center text-slate-500 sm:table-cell xl:hidden">No products match the current filters.</td><td colSpan={inventoryArea === "STOCKROOM" ? 7 : 6} className="hidden px-4 py-10 text-center text-slate-500 xl:table-cell">No products match the current filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!hideDeliveryWorkspace && <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-4 py-3"><h2 className="font-semibold text-slate-900">Recent Deliveries</h2></div>
        <div className="divide-y divide-slate-100">
          {deliveries.slice(0, 10).map((delivery) => (
            <div key={delivery.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="font-semibold text-slate-900">Delivery #{delivery.id} - {delivery.destinationBranch}</p><p className="text-xs text-slate-500">{delivery.deliveryMethod.replaceAll("_", " ")} - {new Date(delivery.scheduledDate).toLocaleDateString()} - {delivery.items.length} item(s)</p></div>
              <select value={delivery.status} onChange={(event) => updateDeliveryStatus(delivery.id, event.target.value)} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold text-slate-700">
                <option value="PENDING">Pending</option><option value="IN_TRANSIT">In Transit</option><option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          ))}
          {!deliveries.length && <p className="px-4 py-8 text-center text-sm text-slate-500">No deliveries yet.</p>}
        </div>
      </div>}

      {productOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={saveProduct} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="text-lg font-semibold">Add Product</h2><button type="button" onClick={() => setProductOpen(false)} aria-label="Close"><XMarkIcon className="h-5 w-5" /></button></div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Category *<select required value={productCategory} onChange={(event) => changeProductCategory(event.target.value)} className={fieldClass}><option value="">Select category</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Sub-category *<select required value={productSubCategory} onChange={(event) => changeProductSubCategory(event.target.value)} className={fieldClass}><option value="">Select sub-category</option>{productCategoryObject?.subCategories.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Product Name *<input required value={productName} onChange={(event) => setProductName(event.target.value)} className={fieldClass} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">SKU / Item Code *<input required maxLength={80} value={productSku} onChange={(event) => setProductSku(event.target.value)} className={fieldClass} /></label>
              <div><label htmlFor="purchasing-initial-stock" className="text-sm font-semibold text-slate-700">Initial Stock *</label><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><input id="purchasing-initial-stock" required type="number" min="0" max={initialQuantityUnit === "cases" ? Math.floor(MAX_PURCHASING_QUANTITY / PURCHASING_PIECES_PER_CASE) : MAX_PURCHASING_QUANTITY} step="1" value={initialQuantity} onChange={(event) => setInitialQuantity(event.target.value)} className={fieldClass} />{productUnit === "pcs" ? <select aria-label="Initial stock entered as" value={initialQuantityUnit} onChange={(event) => { setInitialQuantityUnit(event.target.value); setInitialQuantity(""); }} className={`${fieldClass} max-w-28`}><option value="pcs">pcs</option><option value="cases">cases</option></select> : <span className="mt-1.5 self-center px-2 text-sm text-slate-600">{productUnit}</span>}</div>{productUnit === "pcs" && <p className="mt-1 text-xs font-normal text-slate-600">1 case = {PURCHASING_PIECES_PER_CASE} pcs</p>}</div>
              <label className="text-sm font-semibold text-slate-700">Unit of Measure *<select required value={productUnit} onChange={(event) => { const unit = event.target.value; setProductUnit(unit); setInitialQuantityUnit(unit === "pcs" ? "pcs" : unit); setInitialQuantity("0"); }} className={fieldClass}>{PURCHASING_UNITS.map((unit) => <option key={unit}>{unit}</option>)}</select></label>
              <div><label className="text-sm font-semibold text-slate-700">Reorder Level *<input required type="number" min="0" step="1" value={reorderLevel} onChange={(event) => setReorderLevel(event.target.value)} className={fieldClass} /></label><p className="mt-1 text-xs font-normal text-slate-600">{reorderLevelHelp}</p></div>
              <label className="text-sm font-semibold text-slate-700">Unit Cost{productUnit === "pcs" ? " (per pcs)" : ` (per ${productUnit})`}<input type="number" min="0" step="0.01" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} className={fieldClass} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Assigned Branch / Warehouse *<select required value={productBranch} onChange={(event) => setProductBranch(event.target.value)} className={fieldClass}>{PURCHASING_ASSIGNED_LOCATIONS.map((location) => <option key={location}>{location}</option>)}</select></label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4"><button type="button" onClick={() => setProductOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button><button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Save Product</button></div>
          </form>
        </div>
      )}

      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={saveProductEdit} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="text-lg font-semibold">Edit Product</h2><button type="button" onClick={() => setEditingProduct(null)} aria-label="Close"><XMarkIcon className="h-5 w-5" /></button></div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Category *<select required value={editCategory} onChange={(event) => { const value = event.target.value; setEditCategory(value); const category = editCategories.find((item) => String(item.id) === value); setEditSubCategory(String(category?.subCategories.find((item) => item.active)?.id || "")); }} className={fieldClass}><option value="">Select category</option>{editCategories.map((category) => <option key={category.id} value={category.id}>{category.name}{category.active ? "" : " (inactive)"}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Sub-category *<select required value={editSubCategory} onChange={(event) => setEditSubCategory(event.target.value)} className={fieldClass}><option value="">Select sub-category</option>{editSubCategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.active ? "" : " (inactive)"}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Product Name *<input required maxLength={150} value={editName} onChange={(event) => setEditName(event.target.value)} className={fieldClass} /></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">SKU / Item Code *<input required maxLength={80} value={editSku} onChange={(event) => setEditSku(event.target.value)} className={fieldClass} /></label>
              <div><label className="text-sm font-semibold text-slate-700">Reorder Level *<input required type="number" min="0" step="1" value={editReorderLevel} onChange={(event) => setEditReorderLevel(event.target.value)} className={fieldClass} /></label><p className="mt-1 text-xs font-normal text-slate-600">{reorderLevelHelp}</p></div>
              <label className="text-sm font-semibold text-slate-700">Unit Cost{editUnit === "pcs" ? " (per pcs)" : editUnit ? ` (per ${editUnit})` : ""}<input type="number" min="0" step="0.01" value={editUnitCost} onChange={(event) => setEditUnitCost(event.target.value)} className={fieldClass} /></label>
              {editingProduct.catalogOnly && <label className="flex items-start gap-2 text-sm font-medium text-slate-700 sm:col-span-2"><input type="checkbox" checked={setupCatalogProduct} onChange={(event) => { const checked = event.target.checked; setSetupCatalogProduct(checked); if (checked) { setEditUnit((value) => value || "pcs"); setEditBranch((value) => value || defaultAssignedLocation(inventoryArea)); } }} className="mt-1" /><span>Set up as stock-managed and eligible for delivery. It will start at zero stock.</span></label>}
              {editingProduct.catalogOnly && !setupCatalogProduct && <p className="text-sm text-slate-600 sm:col-span-2">This item remains catalog-only. Editing or moving it will not create stock rows.</p>}
              {(!editingProduct.catalogOnly || setupCatalogProduct) && <>
                <label className="text-sm font-semibold text-slate-700">Unit of Measure *<select required value={editUnit} onChange={(event) => setEditUnit(event.target.value)} className={fieldClass}><option value="">Select unit</option>{PURCHASING_UNITS.map((unit) => <option key={unit}>{unit}</option>)}</select></label>
                <label className="text-sm font-semibold text-slate-700">Assigned Branch / Warehouse *<select required value={editBranch} onChange={(event) => setEditBranch(event.target.value)} className={fieldClass}>{editBranch && !isPurchasingAssignedLocation(editBranch) && <option value={editBranch} disabled>Existing assignment: {editBranch}</option>}{PURCHASING_ASSIGNED_LOCATIONS.map((location) => <option key={location}>{location}</option>)}</select></label>
              </>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4"><button type="button" onClick={() => setEditingProduct(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button><button type="submit" disabled={savingProductAction} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{savingProductAction ? "Saving..." : "Save Changes"}</button></div>
          </form>
        </div>
      )}

      {stockUpdateProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={saveStockUpdate} role="dialog" aria-modal="true" aria-labelledby="stock-update-title" className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 id="stock-update-title" className="text-lg font-semibold">Update Stock</h2><button type="button" disabled={stockUpdateSaving} onClick={() => setStockUpdateProduct(null)} aria-label="Close" className="disabled:opacity-60"><XMarkIcon className="h-5 w-5" /></button></div>
            <div className="space-y-4 p-5">
              <div><p className="font-semibold text-slate-900">{stockUpdateProduct.name}</p><p className="text-sm text-slate-600">Assigned location: {stockUpdateProduct.branch}</p></div>
              <p className="text-sm text-slate-700">Current on-hand: {formatPurchasingStockQuantity(stockUpdateCurrent?.onHand ?? 0, stockUpdateProduct.unit)} | Reserved: {formatPurchasingStockQuantity(stockUpdateCurrent?.reserved ?? 0, stockUpdateProduct.unit)}</p>
              <label className="block text-sm font-semibold text-slate-700">Update type<select value={stockUpdateMode} onChange={(event) => { const mode = event.target.value === "SET" ? "SET" : "ADD"; setStockUpdateMode(mode); setStockUpdateQuantityUnit(stockUpdateProduct.unit || "pcs"); setStockUpdateQuantity(mode === "SET" ? String(stockUpdateCurrent?.onHand ?? 0) : ""); }} className={fieldClass}><option value="ADD">Add quantity</option><option value="SET">Set exact on-hand quantity</option></select></label>
              <div><label htmlFor="stock-update-quantity" className="block text-sm font-semibold text-slate-700">{stockUpdateMode === "ADD" ? "Quantity to add *" : "New on-hand quantity *"}</label><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><input id="stock-update-quantity" required type="number" min={stockUpdateMode === "ADD" ? "1" : "0"} max={stockUpdateQuantityUnit === "cases" ? Math.floor(MAX_PURCHASING_QUANTITY / PURCHASING_PIECES_PER_CASE) : MAX_PURCHASING_QUANTITY} step="1" value={stockUpdateQuantity} onChange={(event) => setStockUpdateQuantity(event.target.value)} className={fieldClass} />{stockUpdateProduct.unit === "pcs" ? <select aria-label="Stock quantity entered as" value={stockUpdateQuantityUnit} onChange={(event) => { setStockUpdateQuantityUnit(event.target.value); setStockUpdateQuantity(""); }} className={`${fieldClass} max-w-28`}><option value="pcs">pcs</option><option value="cases">cases</option></select> : <span className="mt-1.5 self-center px-2 text-sm text-slate-600">{stockUpdateProduct.unit}</span>}</div>{stockUpdateProduct.unit === "pcs" && <p className="mt-1 text-xs font-normal text-slate-600">1 case = {PURCHASING_PIECES_PER_CASE} pcs</p>}</div>
              {stockUpdateError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{stockUpdateError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4"><button type="button" disabled={stockUpdateSaving} onClick={() => setStockUpdateProduct(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:opacity-60">Cancel</button><button type="submit" disabled={stockUpdateSaving} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{stockUpdateSaving ? "Saving..." : "Update Stock"}</button></div>
          </form>
        </div>
      )}

      {deliveryOpen && !hideDeliveryWorkspace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form onSubmit={saveDelivery} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="text-lg font-semibold">Branch Delivery</h2><button type="button" onClick={() => setDeliveryOpen(false)} aria-label="Close"><XMarkIcon className="h-5 w-5" /></button></div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">Destination Branch *<select required value={destinationBranch} onChange={(event) => setDestinationBranch(event.target.value)} className={fieldClass}><option value="">Select branch</option>{branches.map((branch) => <option key={branch}>{branch}</option>)}</select></label>
              <label className="text-sm font-semibold text-slate-700">Delivery Method *<select required value={deliveryMethod} onChange={(event) => setDeliveryMethod(event.target.value)} className={fieldClass}><option value="IN_HOUSE_FLEET">Company Fleet / In-House Driver</option><option value="THIRD_PARTY_COURIER">Third-Party Courier</option><option value="BRANCH_PICKUP">Branch Pick-up</option><option value="DIRECT_SUPPLIER">Direct Supplier Drop-shipment</option></select></label>
              <label className="text-sm font-semibold text-slate-700">Courier / Driver Details<input value={courierDetails} onChange={(event) => setCourierDetails(event.target.value)} className={fieldClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Scheduled Date *<input required type="date" value={scheduledDate} onChange={(event) => setScheduledDate(event.target.value)} className={fieldClass} /></label>
              <label className="text-sm font-semibold text-slate-700">Delivery Status<select value={deliveryStatus} onChange={(event) => setDeliveryStatus(event.target.value)} className={fieldClass}><option value="PENDING">Pending</option><option value="IN_TRANSIT">In Transit</option><option value="DELIVERED">Delivered</option><option value="CANCELLED">Cancelled</option></select></label>
              <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Delivery Notes<textarea value={deliveryNotes} onChange={(event) => setDeliveryNotes(event.target.value)} className={fieldClass} rows={2} /></label>
              <div className="sm:col-span-2"><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-700">Items</h3><button type="button" onClick={() => setDeliveryLines((current) => [...current, { productId: "", sourceBranch: branches.includes("Warehouse") ? "Warehouse" : branches[0] || "", quantity: "1" }])} className="text-sm font-semibold text-blue-700">+ Add Item</button></div>
                <div className="space-y-2">{deliveryLines.map((line, index) => {
                  const product = products.find((item) => String(item.id) === line.productId);
                  return <div key={index} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[2fr_1fr_1fr_auto]"><select value={line.productId} onChange={(event) => setDeliveryLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, productId: event.target.value } : item))} className="rounded-lg border border-slate-300 px-2 py-2 text-sm"><option value="">Select product</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name} - {item.sku}</option>)}</select><select value={line.sourceBranch} onChange={(event) => setDeliveryLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, sourceBranch: event.target.value } : item))} className="rounded-lg border border-slate-300 px-2 py-2 text-sm">{branches.map((branch) => <option key={branch}>{branch}</option>)}</select><div><input type="number" min="1" step="1" value={line.quantity} onChange={(event) => setDeliveryLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: event.target.value } : item))} className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm" /><p className="mt-1 text-[11px] text-slate-500">{product ? `Available: ${availableStock(product, line.sourceBranch)} ${product.unit}` : "Select product"}</p></div><button type="button" onClick={() => setDeliveryLines((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="self-start rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Remove item"><XMarkIcon className="h-4 w-4" /></button></div>;
                })}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4"><button type="button" onClick={() => setDeliveryOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button><button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Save Delivery</button></div>
          </form>
        </div>
      )}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="product-delete-title"
            aria-describedby="product-delete-description"
            className="w-full max-w-lg rounded-xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="product-delete-title" className="text-lg font-semibold text-slate-900">Delete Product</h2>
              <button type="button" disabled={deletingProduct} onClick={() => setProductToDelete(null)} aria-label="Close" className="disabled:opacity-60">
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm font-semibold text-slate-900">Delete &quot;{productToDelete.name}&quot;?</p>
              <p id="product-delete-description" className="text-sm text-slate-700">
                A product can be deleted only when all on-hand and reserved stock is zero and it has no delivery history. Existing non-zero stock and delivery records are never deleted.
              </p>
              {productDeleteBlockReason === "HAS_STOCK" && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  This product still has on-hand or reserved stock. Reduce all locations to zero before deleting it.
                </p>
              )}
              {productDeleteBlockReason === "HAS_DELIVERY_HISTORY" && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  This product has delivery history and cannot be deleted.
                </p>
              )}
              {productDeleteBlockReason === "INVALID_DATA" && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  Stock or delivery history could not be verified. Reload the product list before trying again.
                </p>
              )}
              {deleteProductError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{deleteProductError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" disabled={deletingProduct} onClick={() => setProductToDelete(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">Cancel</button>
              <button
                type="button"
                disabled={deletingProduct || productDeleteBlockReason !== null}
                onClick={() => void confirmProductDelete()}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingProduct ? "Deleting..." : "Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
