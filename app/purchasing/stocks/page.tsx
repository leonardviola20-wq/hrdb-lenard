import { PurchasingStocksPage } from "@/components/purchasing/PurchasingStocksPage";

type StocksPageProps = {
  searchParams: Promise<{ area?: string | string[] }>;
};

export default async function StocksPage({ searchParams }: StocksPageProps) {
  const { area } = await searchParams;
  const inventoryArea = area === "COMMISSARY" ? "COMMISSARY" : "STOCKROOM";
  return <PurchasingStocksPage inventoryArea={inventoryArea} />;
}
