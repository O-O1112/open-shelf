import type {
  DownloadType,
  OpenShelfManifest,
  ResourceCategory,
  ValidationResult,
} from "./types.ts";

const VALID_CATEGORIES = new Set<ResourceCategory>(["code", "prompt", "asset", "app"]);
const VALID_DOWNLOAD_TYPES = new Set<DownloadType>([
  "github_release",
  "repo_zip",
  "external_url",
]);

const ID_REGEX = /^[a-z0-9][a-z0-9._-]{2,80}$/;
const TAG_REGEX = /^[a-z0-9-]{2,24}$/;
const GITHUB_HANDLE_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeRepoRelativePath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (trimmed.includes("\\") || trimmed.includes("\0")) return false;
  if (/^[a-zA-Z]+:/.test(trimmed)) return false;
  if (trimmed.startsWith("/")) return false;
  const segments = trimmed.split("/");
  return segments.every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

export function isSafeCoverPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.startsWith("/covers/") && !trimmed.includes("..") && !trimmed.includes("\\")) {
    return true;
  }
  return isSafeHttpsUrl(trimmed) || isSafeRepoRelativePath(trimmed);
}

export function parseGitHubRepoInput(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\.git$/i, "").replace(/\/+$/, "");
  if (!trimmed) return null;

  const shortMatch = /^([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/.exec(trimmed);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }

  try {
    const url = new URL(trimmed);
    if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
      return null;
    }
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    if (!/^[A-Za-z0-9-]+$/.test(parts[0]) || !/^[A-Za-z0-9._-]+$/.test(parts[1])) {
      return null;
    }
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

export function validateManifest(raw: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, errors: ["openshelf.json 必須為 JSON 物件"], warnings, manifest: null };
  }

  const obj = raw as Record<string, unknown>;

  if (obj.schemaVersion !== 1) {
    errors.push("schemaVersion 必須為 1");
  }

  if (typeof obj.id !== "string" || !ID_REGEX.test(obj.id)) {
    errors.push("id 格式不合法，需為 3-81 字元的小寫英數字、點、底線或連字號（例如 io.github.user.app）");
  }

  if (typeof obj.name !== "string" || obj.name.trim().length < 2 || obj.name.trim().length > 60) {
    errors.push("name 必須為 2-60 字元字串");
  }

  if (
    typeof obj.summary !== "string" ||
    obj.summary.trim().length < 8 ||
    obj.summary.trim().length > 160
  ) {
    errors.push("summary 必須為 8-160 字元的一句話簡介");
  }

  if (typeof obj.category !== "string" || !VALID_CATEGORIES.has(obj.category as ResourceCategory)) {
    errors.push("category 僅支援 code、prompt、asset 或 app");
  }

  if (!Array.isArray(obj.tags) || obj.tags.length < 1 || obj.tags.length > 6) {
    errors.push("tags 需包含 1-6 個標籤");
  } else {
    for (const tag of obj.tags) {
      if (typeof tag !== "string" || !TAG_REGEX.test(tag)) {
        errors.push(`標籤 "${String(tag)}" 僅限 2-24 字元小寫英數字與連字號`);
        break;
      }
    }
  }

  if (typeof obj.version !== "string" || !obj.version.trim() || obj.version.trim().length > 32) {
    errors.push("version 不可為空且不可超過 32 字元");
  }

  if (typeof obj.license !== "string" || obj.license.trim().length < 2 || obj.license.trim().length > 32) {
    errors.push("license 需填寫授權名稱（例如 MIT、Apache-2.0）");
  }

  const author = obj.author as Record<string, unknown> | undefined;
  if (!author || typeof author !== "object") {
    errors.push("缺少 author 欄位");
  } else {
    if (typeof author.name !== "string" || !author.name.trim() || author.name.trim().length > 40) {
      errors.push("author.name 必須為 1-40 字元");
    }
    if (typeof author.github !== "string" || !GITHUB_HANDLE_REGEX.test(author.github)) {
      errors.push("author.github 必須為合法 GitHub 使用者名稱");
    }
    if (author.sponsorUrl !== undefined && author.sponsorUrl !== "" && !isSafeHttpsUrl(author.sponsorUrl)) {
      errors.push("author.sponsorUrl 必須為安全的 https:// 網址");
    }
  }

  const entry = obj.entry as Record<string, unknown> | undefined;
  if (!entry || typeof entry !== "object") {
    errors.push("缺少 entry 欄位");
  } else {
    if (!isSafeRepoRelativePath(entry.readme)) {
      errors.push("entry.readme 必須為 Repo 內的合法相對路徑（例如 README.md）");
    }
    if (entry.cover !== undefined && entry.cover !== "") {
      if (!isSafeCoverPath(entry.cover)) {
        errors.push("entry.cover 必須為安全相對路徑或 https:// 圖片網址");
      }
    } else {
      warnings.push("建議加上 entry.cover 封面圖（16:9 比例），市集卡片展示效果較佳");
    }
    if (entry.copyPayload !== undefined && entry.copyPayload !== "" && !isSafeRepoRelativePath(entry.copyPayload)) {
      errors.push("entry.copyPayload 必須為 Repo 內的合法相對路徑");
    }
    if (
      typeof entry.downloadType !== "string" ||
      !VALID_DOWNLOAD_TYPES.has(entry.downloadType as DownloadType)
    ) {
      errors.push("entry.downloadType 僅支援 github_release、repo_zip 或 external_url");
    } else if (entry.downloadType === "external_url" && !isSafeHttpsUrl(entry.externalUrl)) {
      errors.push("當 downloadType 為 external_url 時，entry.externalUrl 必須為 https:// 網址");
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings, manifest: null };
  }

  return {
    valid: true,
    errors: [],
    warnings,
    manifest: obj as unknown as OpenShelfManifest,
  };
}
