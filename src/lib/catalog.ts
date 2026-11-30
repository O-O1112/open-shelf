import catalogRaw from "@/data/catalog.generated.json";
import type { CatalogItem, ResourceCategory } from "./types";

export const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; zhLabel: string }
> = {
  code: { label: "Code", zhLabel: "程式碼" },
  prompt: { label: "Prompt", zhLabel: "指令" },
  asset: { label: "Asset", zhLabel: "素材" },
  app: { label: "App", zhLabel: "應用程式" },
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

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") || "";
}

export function withBasePath(assetPath: string): string {
  if (!assetPath.startsWith("/")) return assetPath;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
  return `${basePath}${assetPath}`;
}
