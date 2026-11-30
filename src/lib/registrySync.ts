import fs from "node:fs/promises";
import path from "node:path";
import type {
  CatalogItem,
  OpenShelfManifest,
  RegistryEntry,
  RegistryIndex,
} from "./types.ts";
import { validateManifest } from "./manifestValidator.ts";

export interface SyncDependencies {
  rootDir: string;
  fetchImpl?: typeof fetch;
  githubToken?: string;
}

export function buildRawFileUrl(repo: string, branch: string, filePath: string): string {
  const cleanPath = filePath.replace(/^\/+/, "");
  return `https://raw.githubusercontent.com/${repo}/${branch}/${cleanPath}`;
}

export function resolveDownloadUrl(
  manifest: OpenShelfManifest,
  repo: string,
  branch: string,
  latestReleaseUrl?: string | null
): string {
  if (manifest.entry.downloadType === "external_url" && manifest.entry.externalUrl) {
    return manifest.entry.externalUrl;
  }
  if (manifest.entry.downloadType === "github_release") {
    return latestReleaseUrl || `https://github.com/${repo}/releases`;
  }
  return `https://github.com/${repo}/archive/refs/heads/${branch}.zip`;
}

export function resolveCoverUrl(
  cover: string | undefined,
  repo: string,
  branch: string
): string | null {
  if (!cover || !cover.trim()) return null;
  const trimmed = cover.trim();
  if (trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) return null;
  return buildRawFileUrl(repo, branch, trimmed);
}

async function readLocalText(baseDir: string, relPath: string): Promise<string> {
  const fullPath = path.resolve(baseDir, relPath);
  const normalizedBase = path.resolve(baseDir);
  if (!fullPath.startsWith(normalizedBase + path.sep) && fullPath !== normalizedBase) {
    throw new Error(`Unsafe local path outside base directory: ${relPath}`);
  }
  return fs.readFile(fullPath, "utf8");
}

async function fetchRemoteText(
  url: string,
  fetchImpl: typeof fetch,
  headers: Record<string, string>
): Promise<string> {
  const res = await fetchImpl(url, { headers });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

async function syncSingleEntry(
  entry: RegistryEntry,
  deps: SyncDependencies
): Promise<CatalogItem> {
  const branch = entry.branch || "main";
  const repoUrl = `https://github.com/${entry.repo}`;

  if (entry.source === "local" && entry.localPath) {
    const localBase = path.resolve(deps.rootDir, entry.localPath);
    const manifestRaw = JSON.parse(await readLocalText(localBase, "openshelf.json"));
    const checked = validateManifest(manifestRaw);
    if (!checked.valid || !checked.manifest) {
      throw new Error(`Invalid local manifest (${entry.slug}): ${checked.errors.join("; ")}`);
    }
    const manifest = checked.manifest;
    const readmeMarkdown = await readLocalText(localBase, manifest.entry.readme);
    const copyPayload = manifest.entry.copyPayload
      ? await readLocalText(localBase, manifest.entry.copyPayload)
      : null;

    return {
      slug: entry.slug,
      id: manifest.id,
      name: manifest.name,
      summary: manifest.summary,
      category: manifest.category,
      tags: manifest.tags,
      version: manifest.version,
      license: manifest.license,
      authorName: manifest.author.name,
      authorGithub: manifest.author.github,
      authorAvatarUrl: `https://avatars.githubusercontent.com/${manifest.author.github}?s=80`,
      sponsorUrl: manifest.author.sponsorUrl || null,
      repo: entry.repo,
      branch,
      repoUrl,
      downloadUrl: resolveDownloadUrl(manifest, entry.repo, branch, null),
      downloadType: manifest.entry.downloadType,
      coverUrl: resolveCoverUrl(manifest.entry.cover, entry.repo, branch),
      readmeMarkdown,
      copyPayload,
      stars: entry.starsOverride ?? 0,
      updatedAt: null,
      featured: Boolean(entry.featured),
      source: "local",
      syncedAt: new Date().toISOString(),
    };
  }

  const fetchImpl = deps.fetchImpl ?? fetch;
  const apiHeaders: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "OpenShelf-Sync",
  };
  if (deps.githubToken) {
    apiHeaders.Authorization = `Bearer ${deps.githubToken}`;
  }

  let manifestRaw: unknown = entry.manifest ?? null;
  const manifestUrl = buildRawFileUrl(entry.repo, branch, "openshelf.json");
  try {
    const remoteText = await fetchRemoteText(manifestUrl, fetchImpl, apiHeaders);
    manifestRaw = JSON.parse(remoteText);
  } catch (err) {
    if (!manifestRaw) throw err;
  }

  const checked = validateManifest(manifestRaw);
  if (!checked.valid || !checked.manifest) {
    throw new Error(`Invalid remote manifest (${entry.repo}): ${checked.errors.join("; ")}`);
  }
  const manifest = checked.manifest;

  let readmeMarkdown = `# ${manifest.name}\n\n${manifest.summary}`;
  try {
    readmeMarkdown = await fetchRemoteText(
      buildRawFileUrl(entry.repo, branch, manifest.entry.readme),
      fetchImpl,
      apiHeaders
    );
  } catch {
    // Keep minimal summary if README fetch is rate-limited
  }

  let copyPayload: string | null = null;
  if (manifest.entry.copyPayload) {
    try {
      copyPayload = await fetchRemoteText(
        buildRawFileUrl(entry.repo, branch, manifest.entry.copyPayload),
        fetchImpl,
        apiHeaders
      );
    } catch {
      copyPayload = null;
    }
  }

  let stars = entry.starsOverride ?? 0;
  let updatedAt: string | null = null;
  let resolvedLicense = manifest.license;
  const repoRes = await fetchImpl(`https://api.github.com/repos/${entry.repo}`, {
    headers: apiHeaders,
  });
  if (repoRes.ok) {
    const repoJson = (await repoRes.json()) as {
      stargazers_count?: number;
      pushed_at?: string;
      license?: { spdx_id?: string | null } | null;
    };
    stars = entry.starsOverride ?? repoJson.stargazers_count ?? 0;
    updatedAt = repoJson.pushed_at || null;
    if (repoJson.license?.spdx_id && repoJson.license.spdx_id !== "NOASSERTION") {
      resolvedLicense = repoJson.license.spdx_id;
    }
  }

  let latestReleaseUrl: string | null = null;
  let resolvedVersion = manifest.version;
  if (manifest.entry.downloadType === "github_release") {
    const relRes = await fetchImpl(`https://api.github.com/repos/${entry.repo}/releases/latest`, {
      headers: apiHeaders,
    });
    if (relRes.ok) {
      const relJson = (await relRes.json()) as { html_url?: string; tag_name?: string };
      latestReleaseUrl = relJson.html_url || null;
      if (relJson.tag_name) {
        resolvedVersion = relJson.tag_name.replace(/^v/i, "");
      }
    }
  }

  return {
    slug: entry.slug,
    id: manifest.id,
    name: manifest.name,
    summary: manifest.summary,
    category: manifest.category,
    tags: manifest.tags,
    version: resolvedVersion,
    license: resolvedLicense,
    authorName: manifest.author.name,
    authorGithub: manifest.author.github,
    authorAvatarUrl: `https://avatars.githubusercontent.com/${manifest.author.github}?s=80`,
    sponsorUrl: manifest.author.sponsorUrl || null,
    repo: entry.repo,
    branch,
    repoUrl,
    downloadUrl: resolveDownloadUrl(manifest, entry.repo, branch, latestReleaseUrl),
    downloadType: manifest.entry.downloadType,
    coverUrl: resolveCoverUrl(manifest.entry.cover, entry.repo, branch),
    readmeMarkdown,
    copyPayload,
    stars,
    updatedAt,
    featured: Boolean(entry.featured),
    source: "github",
    syncedAt: new Date().toISOString(),
  };
}

export async function syncRegistry(
  index: RegistryIndex,
  deps: SyncDependencies
): Promise<{ items: CatalogItem[]; errors: string[] }> {
  const seenSlugs = new Set<string>();
  const seenIds = new Set<string>();
  const items: CatalogItem[] = [];
  const errors: string[] = [];

  for (const entry of index.entries) {
    if (entry.status !== "approved") continue;
    if (seenSlugs.has(entry.slug)) {
      errors.push(`重複的 slug: ${entry.slug}`);
      continue;
    }
    seenSlugs.add(entry.slug);

    try {
      const item = await syncSingleEntry(entry, deps);
      if (seenIds.has(item.id)) {
        errors.push(`重複的資源 ID: ${item.id}`);
        continue;
      }
      seenIds.add(item.id);
      items.push(item);
    } catch (err) {
      errors.push(`${entry.slug}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { items, errors };
}
