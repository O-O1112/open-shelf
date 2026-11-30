export type ResourceCategory = "code" | "prompt" | "asset" | "app";

export type DownloadType = "github_release" | "repo_zip" | "external_url";

export type RegistryStatus = "approved" | "pending" | "suspended";

export interface OpenShelfManifest {
  schemaVersion: 1;
  id: string;
  name: string;
  summary: string;
  category: ResourceCategory;
  tags: string[];
  version: string;
  license: string;
  author: {
    name: string;
    github: string;
    sponsorUrl?: string;
  };
  entry: {
    readme: string;
    cover?: string;
    copyPayload?: string;
    downloadType: DownloadType;
    externalUrl?: string;
  };
}

export interface RegistryEntry {
  slug: string;
  source?: "github" | "local";
  localPath?: string;
  repo: string;
  branch?: string;
  status: RegistryStatus;
  featured?: boolean;
  starsOverride?: number;
  manifest?: OpenShelfManifest;
}

export interface RegistryIndex {
  schemaVersion: 1;
  updatedAt: string;
  entries: RegistryEntry[];
}

export interface CatalogItem {
  slug: string;
  id: string;
  name: string;
  summary: string;
  category: ResourceCategory;
  tags: string[];
  version: string;
  license: string;
  authorName: string;
  authorGithub: string;
  authorAvatarUrl: string;
  sponsorUrl: string | null;
  repo: string;
  branch: string;
  repoUrl: string;
  downloadUrl: string;
  downloadType: DownloadType;
  coverUrl: string | null;
  readmeMarkdown: string;
  copyPayload: string | null;
  stars: number;
  updatedAt: string | null;
  featured: boolean;
  source: "github" | "local";
  syncedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  manifest: OpenShelfManifest | null;
}
