import catalogRaw from "@/data/catalog.generated.json";
import type { CatalogItem, ResourceCategory } from "./types";

export const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; zhLabel: string; badgeClass: string; tabActiveClass: string }
> = {
  code: {
    label: "Code",
    zhLabel: "程式碼",
    badgeClass: "bg-sky-400/15 text-sky-300 border-sky-400/35",
    tabActiveClass: "border-sky-400 bg-sky-400/15 text-sky-300",
  },
  prompt: {
    label: "Prompt",
    zhLabel: "AI 指令",
    badgeClass: "bg-violet-400/15 text-violet-300 border-violet-400/35",
    tabActiveClass: "border-violet-400 bg-violet-400/15 text-violet-300",
  },
  asset: {
    label: "Asset",
    zhLabel: "設計資源",
    badgeClass: "bg-emerald-400/15 text-emerald-300 border-emerald-400/35",
    tabActiveClass: "border-emerald-400 bg-emerald-400/15 text-emerald-300",
  },
  app: {
    label: "App",
    zhLabel: "應用程式",
    badgeClass: "bg-amber-400/15 text-amber-300 border-amber-400/35",
    tabActiveClass: "border-amber-400 bg-amber-400/15 text-amber-300",
  },
};

export function getCatalogItems(): CatalogItem[] {
  return (catalogRaw as { items: CatalogItem[] }).items ?? [];
}

export function getCatalogItemBySlug(slug: string): CatalogItem | undefined {
  return getCatalogItems().find((item) => item.slug === slug);
}

export function getRegistryRepo(): string {
  return process.env.NEXT_PUBLIC_REGISTRY_REPO?.trim() || "O-O1112/open-shelf";
}

export function withBasePath(assetPath: string): string {
  if (!assetPath.startsWith("/")) return assetPath;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  return `${basePath}${assetPath}`;
}
