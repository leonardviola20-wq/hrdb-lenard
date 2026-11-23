"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowsRightLeftIcon, ChevronDownIcon, PencilSquareIcon, PlusIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useAutoDismissNotice } from "@/components/useAutoDismissNotice";

type InventoryArea = "STOCKROOM" | "COMMISSARY";
type CategoryAreaFilter = InventoryArea | "ALL";
type SubCategory = { id: number; name: string; code: string | null; description: string | null; active: boolean; _count: { products: number } };
type Category = {
  id: number;
  inventoryArea: InventoryArea;
  name: string;
  code: string | null;
  description: string | null;
  active: boolean;
  _count: { products: number };
  subCategories: SubCategory[];
};
type CategoryDialog =
  | { kind: "category"; action: "create"; inventoryArea: InventoryArea }
  | { kind: "category"; action: "edit"; inventoryArea: InventoryArea; id: number }
  | { kind: "subcategory"; action: "create"; inventoryArea: InventoryArea; parentCategoryId: number }
  | { kind: "subcategory"; action: "edit"; inventoryArea: InventoryArea; id: number; parentCategoryId: number };

const fieldClass = "mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const inventoryAreas: InventoryArea[] = ["STOCKROOM", "COMMISSARY"];
const categoryAreaFilters: CategoryAreaFilter[] = ["ALL", ...inventoryAreas];
const areaLabels: Record<CategoryAreaFilter, string> = { ALL: "All", STOCKROOM: "Stockroom", COMMISSARY: "Commissary" };

async function fetchCategories(): Promise<Category[]> {
  const response = await fetch("/api/purchasing/categories");
  let data: { error?: string; categories?: Category[] } | null;
  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`Unable to load purchasing categories (HTTP ${response.status})`);
    }
    throw new Error("The category service returned an invalid response");
  }
  if (!response.ok) {
    throw new Error(data?.error || `Unable to load purchasing categories (HTTP ${response.status})`);
  }
  if (!Array.isArray(data?.categories)) {
    throw new Error("The category service returned invalid category data");
  }
  return data.categories;
}

export function PurchasingCatalogWorkspace() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [inventoryArea, setInventoryArea] = useState<CategoryAreaFilter>("ALL");
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<number>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useAutoDismissNotice(notice, () => setNotice(""));
  const [dialog, setDialog] = useState<CategoryDialog | null>(null);
  const [entryName, setEntryName] = useState("");
  const [entryCode, setEntryCode] = useState("");
  const [entryDescription, setEntryDescription] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [transferCategory, setTransferCategory] = useState<Category | null>(null);
  const [transferError, setTransferError] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [subCategoryToDelete, setSubCategoryToDelete] = useState<{ category: Category; subCategory: SubCategory } | null>(null);
  const [subCategoryDeleteError, setSubCategoryDeleteError] = useState("");
  const [deletingSubCategory, setDeletingSubCategory] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCategories(await fetchCategories());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load purchasing categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const nextCategories = await fetchCategories();
        if (active) setCategories(nextCategories);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load purchasing categories");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => { active = false; };
  }, []);

  const visibleCategories = useMemo(
    () => inventoryArea === "ALL" ? categories : categories.filter((category) => category.inventoryArea === inventoryArea),
    [categories, inventoryArea],
  );
  const displayedAreas = inventoryArea === "ALL" ? inventoryAreas : [inventoryArea];
  const parentCategory = dialog?.kind === "subcategory"
    ? categories.find((category) => category.id === dialog.parentCategoryId)
    : undefined;

  function resetEntryFields() {
    setEntryName("");
    setEntryCode("");
    setEntryDescription("");
    setSaveError("");
  }

  function openCreateCategory(area: InventoryArea) {
    resetEntryFields();
    setDialog({ kind: "category", action: "create", inventoryArea: area });
  }

  function openAddSubCategory(category: Category) {
    resetEntryFields();
    setDialog({
      kind: "subcategory",
      action: "create",
      inventoryArea: category.inventoryArea,
      parentCategoryId: category.id,
    });
  }

  function openEditCategory(category: Category) {
    setEntryName(category.name);
    setEntryCode(category.code || "");
    setEntryDescription(category.description || "");
    setSaveError("");
    setDialog({ kind: "category", action: "edit", inventoryArea: category.inventoryArea, id: category.id });
  }

  function openEditSubCategory(category: Category, subCategory: SubCategory) {
    setEntryName(subCategory.name);
    setEntryCode(subCategory.code || "");
    setEntryDescription(subCategory.description || "");
    setSaveError("");
    setDialog({
      kind: "subcategory",
      action: "edit",
      inventoryArea: category.inventoryArea,
      id: subCategory.id,
      parentCategoryId: category.id,
    });
  }

  function toggleCategory(categoryId: number) {
    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      if (next.has(categoryId)) next.delete(categoryId);
      else next.add(categoryId);
      return next;
    });
  }

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    if (!dialog) return;
    const isCategory = dialog.kind === "category";
    const endpoint = isCategory ? "/api/purchasing/categories" : "/api/purchasing/subcategories";
    const url = dialog.action === "edit" ? `${endpoint}/${dialog.id}` : endpoint;
    const body = {
      inventoryArea: dialog.inventoryArea,
      ...(dialog.kind === "subcategory" ? { categoryId: dialog.parentCategoryId } : {}),
      name: entryName,
      code: entryCode,
      description: entryDescription,
    };

    setSaving(true);
    try {
      const response = await fetch(url, {
        method: dialog.action === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Unable to save ${isCategory ? "category" : "sub-category"}`);
      if (dialog.kind === "subcategory" && dialog.action === "create") {
        setExpandedCategoryIds((current) => new Set(current).add(dialog.parentCategoryId));
      }
      setNotice(`${dialog.action === "edit" ? "Updated" : "Added"} ${isCategory ? "category" : "sub-category"}.`);
      setDialog(null);
      resetEntryFields();
      await load();
    } catch (saveError) {
      setSaveError(saveError instanceof Error ? saveError.message : "Unable to save catalog entry");
    } finally {
      setSaving(false);
    }
  }

  async function confirmCategoryTransfer() {
    if (!transferCategory) return;
    const category = transferCategory;
    const destinationInventoryArea = category.inventoryArea === "STOCKROOM" ? "COMMISSARY" : "STOCKROOM";
    setTransferError("");
    setTransferring(true);

    try {
      const response = await fetch(`/api/purchasing/categories/${category.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceInventoryArea: category.inventoryArea,
          destinationInventoryArea,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to transfer category");
      setNotice(`Transferred "${category.name}" and its contents to ${areaLabels[destinationInventoryArea]}.`);
      setTransferCategory(null);
      await load();
    } catch (transferError) {
      setTransferError(transferError instanceof Error ? transferError.message : "Unable to transfer category");
    } finally {
      setTransferring(false);
    }
  }

  async function confirmCategoryDelete() {
    if (!categoryToDelete || categoryToDelete._count.products > 0) return;
    const category = categoryToDelete;
    setDeleteError("");
    setDeleting(true);

    try {
      const response = await fetch(
        `/api/purchasing/categories/${category.id}?inventoryArea=${category.inventoryArea}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete category");
      setNotice(`Deleted category "${category.name}".`);
      setCategoryToDelete(null);
      await load();
    } catch (deleteError) {
      setDeleteError(deleteError instanceof Error ? deleteError.message : "Unable to delete category");
    } finally {
      setDeleting(false);
    }
  }

  function openDeleteSubCategory(category: Category, subCategory: SubCategory) {
    setSubCategoryDeleteError("");
    setSubCategoryToDelete({ category, subCategory });
  }

  async function confirmSubCategoryDelete() {
    if (!subCategoryToDelete || subCategoryToDelete.subCategory._count.products > 0) return;
    const { category, subCategory } = subCategoryToDelete;
    setSubCategoryDeleteError("");
    setDeletingSubCategory(true);

    try {
      const response = await fetch(
        `/api/purchasing/subcategories/${subCategory.id}?inventoryArea=${category.inventoryArea}`,
        { method: "DELETE" },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete sub-category");
      setNotice(`Deleted sub-category "${subCategory.name}" from "${category.name}".`);
      setSubCategoryToDelete(null);
      await load();
    } catch (deleteError) {
      setSubCategoryDeleteError(deleteError instanceof Error ? deleteError.message : "Unable to delete sub-category");
    } finally {
      setDeletingSubCategory(false);
    }
  }

  return (
    <div className="mt-5">
      {error && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button type="button" onClick={() => void load()} className="font-semibold underline">Retry</button></div>}
      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Inventory area" className="flex border-b border-slate-200">
          {categoryAreaFilters.map((area) => (
            <button
              key={area}
              id={`categories-tab-${area.toLowerCase()}`}
              type="button"
              role="tab"
              aria-selected={inventoryArea === area}
              aria-controls="categories-panel"
              onClick={() => { setInventoryArea(area); setExpandedCategoryIds(new Set()); }}
              className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${inventoryArea === area ? "border-blue-700 text-blue-800" : "border-transparent text-slate-600 hover:text-slate-900"}`}
            >
              {areaLabels[area]}
            </button>
          ))}
        </div>
        {inventoryArea !== "ALL" && (
          <button type="button" onClick={() => openCreateCategory(inventoryArea)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">
            <PlusIcon className="h-4 w-4" />Add Category
          </button>
        )}
      </div>

      <div id="categories-panel" role="tabpanel" aria-labelledby={`categories-tab-${inventoryArea.toLowerCase()}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading categories...</div> : visibleCategories.length || inventoryArea === "ALL" ? (
          <div className="divide-y divide-slate-200">
            {displayedAreas.map((area) => {
              const areaCategories = visibleCategories.filter((category) => category.inventoryArea === area);
              return (
                <section key={area} aria-labelledby={`category-area-${area.toLowerCase()}`}>
                  {inventoryArea === "ALL" && (
                    <div className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                      <h2 id={`category-area-${area.toLowerCase()}`} className="text-sm font-bold text-slate-800">{areaLabels[area]}</h2>
                      <button type="button" onClick={() => openCreateCategory(area)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-100">
                        <PlusIcon className="h-4 w-4" />Add Category
                      </button>
                    </div>
                  )}
                  {areaCategories.length ? (
                    <div className="divide-y divide-slate-200">
                      {areaCategories.map((category) => {
                        const isExpanded = expandedCategoryIds.has(category.id);
                        const destinationInventoryArea = category.inventoryArea === "STOCKROOM" ? "COMMISSARY" : "STOCKROOM";
                        const areaContext = inventoryArea === "ALL" ? ` in ${areaLabels[category.inventoryArea]}` : "";
                        return (
                          <section key={category.id}>
                            <div className="flex items-center gap-2 p-2 sm:p-3">
                              <button
                                type="button"
                                aria-label={`${isExpanded ? "Collapse" : "Expand"} ${category.name}${areaContext}`}
                                aria-expanded={isExpanded}
                                onClick={() => toggleCategory(category.id)}
                                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-left text-slate-900 hover:bg-slate-50"
                              >
                                <ChevronDownIcon className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isExpanded ? "" : "-rotate-90"}`} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-semibold">{category.name}</span>
                                  {(category.code || category.description) && (
                                    <span className="block truncate text-xs font-normal text-slate-600">
                                      {[category.code && `Code: ${category.code}`, category.description].filter(Boolean).join(" · ")}
                                    </span>
                                  )}
                                </span>
                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${category.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{category.active ? "Active" : "Inactive"}</span>
                                <span className="hidden text-xs text-slate-500 sm:inline">{category.subCategories.length} sub-categories</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`Add sub-category to ${category.name}${areaContext}`}
                                disabled={!category.active}
                                onClick={() => openAddSubCategory(category)}
                                className="rounded-lg p-2 text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400"
                              >
                                <PlusIcon className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Transfer ${category.name} to ${areaLabels[destinationInventoryArea]}`}
                                title={`Transfer to ${areaLabels[destinationInventoryArea]}`}
                                onClick={() => { setTransferError(""); setTransferCategory(category); }}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <ArrowsRightLeftIcon className="h-4 w-4" />
                                <span className="hidden sm:inline">Move to {areaLabels[destinationInventoryArea]}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit ${category.name}${areaContext}`}
                                onClick={() => openEditCategory(category)}
                                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <PencilSquareIcon className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete category ${category.name}${areaContext}`}
                                title={`Delete category ${category.name}`}
                                onClick={() => { setDeleteError(""); setCategoryToDelete(category); }}
                                className="rounded-lg p-2 text-red-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <TrashIcon className="h-4 w-4" />
                              </button>
                            </div>
                            {isExpanded && (
                              <div className="border-t border-slate-100 bg-slate-50/70 py-1 pl-8 pr-3 sm:pl-12">
                                {category.subCategories.length ? (
                                  <ul className="divide-y divide-slate-200">
                                    {category.subCategories.map((subCategory) => (
                                      <li key={subCategory.id} className="flex items-center gap-3 py-2.5">
                                        <span className="min-w-0 flex-1">
                                          <span className="block truncate text-sm text-slate-800">{subCategory.name}</span>
                                          {(subCategory.code || subCategory.description) && (
                                            <span className="block truncate text-xs text-slate-600">
                                              {[subCategory.code && `Code: ${subCategory.code}`, subCategory.description].filter(Boolean).join(" · ")}
                                            </span>
                                          )}
                                        </span>
                                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${subCategory.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{subCategory.active ? "Active" : "Inactive"}</span>
                                        <button
                                          type="button"
                                          aria-label={`Edit ${subCategory.name} in ${category.name}`}
                                          onClick={() => openEditSubCategory(category, subCategory)}
                                          className="rounded-lg p-2 text-slate-600 hover:bg-white hover:text-slate-900"
                                        >
                                          <PencilSquareIcon className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Delete sub-category ${subCategory.name} in ${category.name}`}
                                          title={`Delete sub-category in ${category.name}`}
                                          onClick={() => openDeleteSubCategory(category, subCategory)}
                                          className="rounded-lg p-2 text-red-600 hover:bg-white hover:text-red-700"
                                        >
                                          <TrashIcon className="h-4 w-4" />
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                ) : <p className="py-3 text-sm text-slate-500">No sub-categories yet.</p>}
                              </div>
                            )}
                          </section>
                        );
                      })}
                    </div>
                  ) : inventoryArea === "ALL" ? (
                    <p className="px-4 py-3 text-sm text-slate-500">No categories in {areaLabels[area]} yet.</p>
                  ) : null}
                </section>
              );
            })}
          </div>
        ) : <div className="p-8 text-center text-sm text-slate-600">No categories found for {areaLabels[inventoryArea]}.</div>}
      </div>

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" onSubmit={saveEntry} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="category-dialog-title" className="text-lg font-semibold text-slate-900">{dialog.action === "edit" ? "Edit" : "Add"} {dialog.kind === "category" ? "Category" : "Sub-category"}</h2>
              <button type="button" onClick={() => setDialog(null)} aria-label="Close"><XMarkIcon className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4 p-5">
              {saveError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{saveError}</p>}
              <p className="text-sm text-slate-600">{areaLabels[dialog.inventoryArea]}{dialog.kind === "subcategory" && parentCategory ? ` / ${parentCategory.name}` : ""}</p>
              <label className="block text-sm font-semibold text-slate-700">{dialog.kind === "category" ? "Category Name" : "Sub-category Name"} *<input required maxLength={100} value={entryName} onChange={(event) => setEntryName(event.target.value)} className={fieldClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Code<input value={entryCode} onChange={(event) => setEntryCode(event.target.value)} className={fieldClass} /></label>
              <label className="block text-sm font-semibold text-slate-700">Description<textarea value={entryDescription} onChange={(event) => setEntryDescription(event.target.value)} className={fieldClass} rows={3} /></label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" onClick={() => setDialog(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving ? "Saving..." : dialog.action === "edit" ? "Save Changes" : "Add"}</button>
            </div>
          </form>
        </div>
      )}

      {transferCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="category-transfer-title" className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="category-transfer-title" className="text-lg font-semibold text-slate-900">Transfer Category</h2>
              <button type="button" disabled={transferring} onClick={() => setTransferCategory(null)} aria-label="Close" className="disabled:opacity-60"><XMarkIcon className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm font-semibold text-slate-900">{transferCategory.name}: {areaLabels[transferCategory.inventoryArea]} to {areaLabels[transferCategory.inventoryArea === "STOCKROOM" ? "COMMISSARY" : "STOCKROOM"]}</p>
              <p className="text-sm text-slate-700">This transfers the category, all of its sub-categories, and every assigned product together. Stock quantities, locations, and delivery history will remain unchanged.</p>
              <p className="text-sm text-slate-600">The transfer will be blocked if the destination already contains the category or a matching product name, or if this category contains duplicate product names.</p>
              {transferError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{transferError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" disabled={transferring} onClick={() => setTransferCategory(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">Cancel</button>
              <button type="button" disabled={transferring} onClick={() => void confirmCategoryTransfer()} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{transferring ? "Transferring..." : "Confirm Transfer"}</button>
            </div>
          </div>
        </div>
      )}

      {categoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="category-delete-title"
            aria-describedby="category-delete-description"
            className="w-full max-w-lg rounded-xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="category-delete-title" className="text-lg font-semibold text-slate-900">Delete Category</h2>
              <button type="button" disabled={deleting} onClick={() => setCategoryToDelete(null)} aria-label="Close" className="disabled:opacity-60">
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm font-semibold text-slate-900">
                Delete category &quot;{categoryToDelete.name}&quot;?
              </p>
              <p id="category-delete-description" className="text-sm text-slate-700">
                Its {categoryToDelete.subCategories.length} sub-categories will also be deleted. Categories with products cannot be deleted; product stock and delivery history are never removed.
              </p>
              {categoryToDelete._count.products > 0 && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  This category has {categoryToDelete._count.products} assigned {categoryToDelete._count.products === 1 ? "product" : "products"}. Reassign them to another category before deleting.
                </p>
              )}
              {deleteError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{deleteError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" disabled={deleting} onClick={() => setCategoryToDelete(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">Cancel</button>
              <button
                type="button"
                disabled={deleting || categoryToDelete._count.products > 0}
                onClick={() => void confirmCategoryDelete()}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete Category"}
              </button>
            </div>
          </div>
        </div>
      )}
      {subCategoryToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="subcategory-delete-title"
            aria-describedby="subcategory-delete-description"
            className="w-full max-w-lg rounded-xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="subcategory-delete-title" className="text-lg font-semibold text-slate-900">Delete Sub-category</h2>
              <button type="button" disabled={deletingSubCategory} onClick={() => setSubCategoryToDelete(null)} aria-label="Close" className="disabled:opacity-60">
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <p className="text-sm font-semibold text-slate-900">
                Delete &quot;{subCategoryToDelete.subCategory.name}&quot; from &quot;{subCategoryToDelete.category.name}&quot;?
              </p>
              <p id="subcategory-delete-description" className="text-sm text-slate-700">
                Only sub-categories without assigned products can be deleted. Product stock and delivery history are never removed.
              </p>
              {subCategoryToDelete.subCategory._count.products > 0 && (
                <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                  This sub-category has {subCategoryToDelete.subCategory._count.products} assigned {subCategoryToDelete.subCategory._count.products === 1 ? "product" : "products"}. Reassign them before deleting.
                </p>
              )}
              {subCategoryDeleteError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{subCategoryDeleteError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
              <button type="button" disabled={deletingSubCategory} onClick={() => setSubCategoryToDelete(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">Cancel</button>
              <button
                type="button"
                disabled={deletingSubCategory || subCategoryToDelete.subCategory._count.products > 0}
                onClick={() => void confirmSubCategoryDelete()}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deletingSubCategory ? "Deleting..." : "Delete Sub-category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
