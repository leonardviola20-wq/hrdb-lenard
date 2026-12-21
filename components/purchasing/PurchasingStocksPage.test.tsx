import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PurchasingPage from "@/app/purchasing/page";
import StocksPage from "@/app/purchasing/stocks/page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Purchasing Stocks page", () => {
  it("replaces the Stockroom and Commissary launcher cards with one Stocks card", () => {
    render(<PurchasingPage />);

    expect(screen.getByRole("link", { name: /Open Stocks/ })).toHaveAttribute("href", "/purchasing/stocks");
    expect(screen.queryByRole("link", { name: /Open Stockroom/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Open Commissary/ })).not.toBeInTheDocument();
  });

  it("opens the tab selected by the URL and keeps both area tabs addressable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ categories: [], branches: [], products: [], deliveries: [], allProductSkus: [] }),
    }));
    const page = await StocksPage({ searchParams: Promise.resolve({ area: "COMMISSARY" }) });
    render(page);

    const commissaryTab = await screen.findByRole("tab", { name: "Commissary" });
    expect(commissaryTab).toHaveAttribute("aria-selected", "true");
    expect(commissaryTab).toHaveAttribute("href", "/purchasing/stocks?area=COMMISSARY");
    expect(screen.getByRole("tablist", { name: "Inventory area" })).toHaveClass("mt-0");
    expect(screen.getByRole("tab", { name: "Stockroom" })).toHaveAttribute(
      "href",
      "/purchasing/stocks?area=STOCKROOM",
    );
    expect(await screen.findByRole("region", { name: "Inventory product list" })).toBeInTheDocument();
  });
});
