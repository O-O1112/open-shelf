import fs from "node:fs/promises";
import path from "node:path";
import type { RegistryIndex } from "../src/lib/types.ts";
import { syncRegistry } from "../src/lib/registrySync.ts";

async function main() {
  const rootDir = process.cwd();
  const indexPath = path.resolve(rootDir, "registry/index.json");
  const outPath = path.resolve(rootDir, "src/data/catalog.generated.json");

  const rawIndex = JSON.parse(await fs.readFile(indexPath, "utf8")) as RegistryIndex;
  const { items, errors } = await syncRegistry(rawIndex, {
    rootDir,
    githubToken: process.env.GITHUB_TOKEN || undefined,
  });

  if (errors.length > 0) {
    console.warn("[sync-registry] Warnings/skipped entries:\n- " + errors.join("\n- "));
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(
    outPath,
    JSON.stringify({ generatedAt: new Date().toISOString(), count: items.length, items }, null, 2),
    "utf8"
  );

  console.log(`[sync-registry] Synced ${items.length} resource(s) -> ${path.relative(rootDir, outPath)}`);
}

main().catch((err) => {
  console.error("[sync-registry] Fatal error:", err);
  process.exit(1);
});
