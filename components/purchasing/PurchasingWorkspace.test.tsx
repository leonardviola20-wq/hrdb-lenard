import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PurchasingWorkspace } from "./PurchasingWorkspace";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("PurchasingWorkspace", () => {
  it("shows four summary cards and filters only by the selected stock status", async () => {
    const category = {
      id: 1,
      name: "Supplies",
      code: "SUP",
      description: null,
      active: true,
      subCategories: [{ id: 2, categoryId: 1, name: "Dry Goods", code: "DG", active: true }],
    };
    const createProduct = (
      id: number,
      name: string,
      onHand: number,
      reorderLevel: number,
      catalogOnly = false,
    ) => ({
      id,
      sku: `SUPDG00${id}`,
      name,
      categoryId: 1,
      subCategoryId: 2,
      unit: "pcs",
      catalogOnly,
      reorderLevel,
      unitCost: "2.00",
      branch: "Stockroom",
      category,
      subCategory: category.subCategories[0],
      stocks: [{ id, branch: "Stockroom", onHand, reserved: 0 }],
      _count: { deliveryItems: 0 },
    });
    const products = [
      createProduct(1, "Low Product", 4, 5),
      createProduct(2, "Out Product", 0, 5),
      createProduct(3, "In Product", 10, 5),
      createProduct(4, "Catalog Item", 0, 5, true),
    ];
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        categories: [category],
        branches: ["Stockroom"],
        products,
        deliveries: [],
        allProductSkus: products.map((product) => product.sku),
      }),
    }));

    render(<PurchasingWorkspace inventoryArea="STOCKROOM" hideDeliveryWorkspace />);

    const inventory = await screen.findByRole("region", { name: "Inventory product list" });
    const totalProductsCard = screen.getByRole("button", { name: "Total Products: 4" });
    expect(screen.getByRole("button", { name: "Low Stock: 1" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Out of Stock: 1" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Categories").parentElement).toHaveTextContent("1");
    expect(screen.getByText("Categories").closest("button")).toBeNull();
    expect(totalProductsCard.parentElement).toHaveClass("hidden", "sm:grid", "lg:grid-cols-4");

    fireEvent.click(screen.getByRole("button", { name: "Low Stock: 1" }));
    expect(within(inventory).getByRole("row", { name: /Low Product/ })).toBeInTheDocument();
    expect(within(inventory).queryByRole("row", { name: /Out Product/ })).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search name or SKU"), { target: { value: "Out Product" } });
    expect(within(inventory).queryByRole("row", { name: /Out Product/ })).not.toBeInTheDocument();
    fireEvent.click(totalProductsCard);
    expect(within(inventory).getByRole("row", { name: /Out Product/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Out of Stock: 1" }));
    expect(within(inventory).getByRole("row", { name: /Out Product/ })).toBeInTheDocument();
  });

  it("shows Commissary's stock-add column before Product and retains the mobile product action", async () => {
    const category = {
      id: 1,
      name: "Supplies",
      code: "SUP",
      description: null,
      active: true,
      subCategories: [{ id: 2, categoryId: 1, name: "Dry Goods", code: "DG", active: true }],
    };
    const product = {
      id: 1,
      sku: "SUPDG001",
      name: "Rice",
      categoryId: 1,
      subCategoryId: 2,
      unit: "pcs",
      catalogOnly: false,
      reorderLevel: 10,
      unitCost: "2.00",
      branch: "Commissary",
      category,
      subCategory: category.subCategories[0],
      stocks: [{ id: 1, branch: "Commissary", onHand: 5, reserved: 0 }],
      _count: { deliveryItems: 0 },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        categories: [category],
        branches: ["Commissary"],
        products: [product],
        deliveries: [],
        allProductSkus: [product.sku],
      }),
    }));

    render(<PurchasingWorkspace inventoryArea="COMMISSARY" hideDeliveryWorkspace />);

    const addStockButton = await screen.findByRole("button", { name: "Add stock for Rice" });
    const addProductButton = screen.getByRole("button", { name: "Add Product" });
    const toolbar = addProductButton.parentElement?.parentElement?.parentElement;
    if (!toolbar) throw new Error("The inventory toolbar must contain Add Product");
    expect(toolbar).toHaveClass("mb-4");
    expect(toolbar).not.toHaveClass("rounded-xl", "border", "bg-white", "p-3");
    expect(screen.queryByRole("option", { name: "All locations" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "All stock status" })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Update stock" })).toHaveClass("hidden", "sm:table-cell");

    const productCell = screen.getByRole("cell", { name: /Rice/ });
    const addStockCell = addStockButton.closest("td");
    if (!addStockCell) throw new Error("The stock-add button must be inside a table cell");
    expect(addStockCell).toHaveClass("hidden", "sm:table-cell");
    expect(addStockCell.nextElementSibling).toBe(productCell);
    expect(within(productCell).getByRole("button", { name: "Update stock for Rice" })).toHaveClass("sm:hidden");

    fireEvent.click(addStockButton);
    expect(await screen.findByRole("dialog")).toHaveTextContent("Quantity to add *");
  });
});
