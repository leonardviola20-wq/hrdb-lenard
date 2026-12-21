import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PurchasingCatalogWorkspace } from "./PurchasingCatalogWorkspace";

type InventoryArea = "STOCKROOM" | "COMMISSARY";

function categoryFixture(
  id: number,
  inventoryArea: InventoryArea,
  name: string,
  active = true,
) {
  return {
    id,
    inventoryArea,
    name,
    code: `${name.slice(0, 3).toUpperCase()}`,
    description: `${name} supplies`,
    active,
    _count: { products: 0 },
    subCategories: [],
  };
}

function renderWorkspace(categories: ReturnType<typeof categoryFixture>[]) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ categories }),
  }));
  return render(<PurchasingCatalogWorkspace />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("PurchasingCatalogWorkspace", () => {
  it("defaults to Stockroom and shows area-specific card headers without an All tab", async () => {
    renderWorkspace([
      categoryFixture(1, "STOCKROOM", "Beverages"),
      categoryFixture(2, "COMMISSARY", "Appetizers"),
    ]);

    const stockroomTab = await screen.findByRole("tab", { name: "Stockroom" });
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(stockroomTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "categories-tab-stockroom");
    expect(screen.getByRole("heading", { level: 2, name: "Stockroom" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Category" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Beverages" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expand Appetizers" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Commissary" }));
    expect(screen.getByRole("tab", { name: "Commissary" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "categories-tab-commissary");
    expect(screen.getByRole("heading", { level: 2, name: "Commissary" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Category" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand Appetizers" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Expand Beverages" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add Category" }));
    const addCategoryDialog = await screen.findByRole("dialog", { name: "Add Category" });
    expect(addCategoryDialog).toHaveTextContent("Commissary");
  });

  it("omits sub-category counts, status badges, and transfer actions", async () => {
    renderWorkspace([categoryFixture(1, "STOCKROOM", "Beverages")]);

    await screen.findByRole("button", { name: "Expand Beverages" });
    expect(screen.queryByText(/\d+ sub-categories/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Transfer Beverages to/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Move to (Commissary|Stockroom)/)).not.toBeInTheDocument();
    expect(screen.queryByText("Active")).not.toBeInTheDocument();

    const subLabel = screen.getByText("Code: BEV · Beverages supplies");
    expect(subLabel).toHaveClass("hidden", "sm:block");

    const actionsButton = screen.getByRole("button", { name: "Actions for Beverages" });
    expect(actionsButton).toHaveAttribute("aria-haspopup", "menu");
    expect(actionsButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("runs each category action from the three-dot menu and closes it on selection", async () => {
    renderWorkspace([categoryFixture(1, "STOCKROOM", "Beverages")]);
    const openMenu = async () => {
      const actionsButton = await screen.findByRole("button", { name: "Actions for Beverages" });
      fireEvent.click(actionsButton);
      return screen.findByRole("menu", { name: "Actions for Beverages" });
    };

    const menu = await openMenu();
    expect(menu).toContainElement(screen.getByRole("menuitem", { name: "Add Sub-category" }));
    expect(menu).toContainElement(screen.getByRole("menuitem", { name: "Edit" }));
    expect(menu).toContainElement(screen.getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Add Sub-category" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(await screen.findByRole("dialog", { name: "Add Sub-category" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(await screen.findByRole("dialog", { name: "Edit Category" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("alertdialog", { name: "Delete Category" })).toBeInTheDocument();
  });

  it("closes the category action menu on Escape and outside pointer interaction", async () => {
    renderWorkspace([categoryFixture(1, "STOCKROOM", "Beverages")]);
    const actionsButton = await screen.findByRole("button", { name: "Actions for Beverages" });

    fireEvent.click(actionsButton);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(actionsButton).toHaveFocus();

    fireEvent.click(actionsButton);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("keeps Add Sub-category disabled for an inactive category", async () => {
    renderWorkspace([categoryFixture(1, "STOCKROOM", "Archived", false)]);
    fireEvent.click(await screen.findByRole("button", { name: "Actions for Archived" }));

    expect(screen.getByRole("menuitem", { name: "Add Sub-category" })).toBeDisabled();
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeEnabled();
  });
});
