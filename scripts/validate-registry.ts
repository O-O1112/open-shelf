import fs from "node:fs/promises";
import path from "node:path";
import type { RegistryIndex } from "../src/lib/types.ts";
import { syncRegistry } from "../src/lib/registrySync.ts";

async function main() {
  const rootDir = process.cwd();
  const indexPath = path.resolve(rootDir, "registry/index.json");
  const rawIndex = JSON.parse(await fs.readFile(indexPath, "utf8")) as RegistryIndex;

  if (!Array.isArray(rawIndex.entries)) {
    throw new Error("registry/index.json must contain an entries array");
  }

  const slugRegex = /^[a-z0-9][a-z0-9-]{1,60}$/;
  for (const entry of rawIndex.entries) {
    if (!slugRegex.test(entry.slug)) {
      throw new Error(`Invalid slug format in registry/index.json: ${entry.slug}`);
    }
    if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(entry.repo)) {
      throw new Error(`Invalid repo format for ${entry.slug}: ${entry.repo}`);
    }
  }

  const { items, errors } = await syncRegistry(rawIndex, {
    rootDir,
    githubToken: process.env.GITHUB_TOKEN || undefined,
  });

  if (errors.length > 0) {
    console.error("[validate-registry] Validation errors:\n- " + errors.join("\n- "));
    process.exit(1);
  }

  console.log(`[validate-registry] Passed all checks (${items.length} approved entries verified).`);
}

main().catch((err) => {
  console.error("[validate-registry] Fatal:", err);
  process.exit(1);
});
