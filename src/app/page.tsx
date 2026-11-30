import { MarketplaceClient } from "@/components/MarketplaceClient";
import { getCatalogItems } from "@/lib/catalog";

export default function HomePage() {
  const items = getCatalogItems();
  return <MarketplaceClient items={items} />;
}
