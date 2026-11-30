import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import type { RegistryIndex } from "../src/lib/types.ts";
import { syncRegistry } from "../src/lib/registrySync.ts";

test("syncRegistry loads built-in local examples and skips suspended items", async () => {
  const rootDir = process.cwd();
  const index: RegistryIndex = {
    schemaVersion: 1,
    updatedAt: "2026-11-30T00:00:00Z",
    entries: [
      {
        slug: "use-command-palette",
        source: "local",
        localPath: "registry/examples/use-command-palette",
        repo: "O-O1112/open-shelf",
        branch: "main",
        status: "approved",
        featured: true,
        starsOverride: 42,
      },
      {
        slug: "bad-suspended-item",
        source: "local",
        localPath: "registry/examples/non-existent",
        repo: "O-O1112/open-shelf",
        status: "suspended",
      },
    ],
  };

  const result = await syncRegistry(index, { rootDir });
  assert.deepEqual(result.errors, []);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].slug, "use-command-palette");
  assert.equal(result.items[0].stars, 42);
  assert.ok(result.items[0].copyPayload?.includes("useCommandPalette"));
});

test("syncRegistry syncs mocked remote GitHub repo and rejects duplicate IDs", async () => {
  const remoteManifest = {
    schemaVersion: 1,
    id: "io.github.demo.skill",
    name: "Remote Skill",
    summary: "Mocked remote GitHub resource synced via fetch.",
    category: "prompt",
    tags: ["skill", "ai"],
    version: "1.2.0",
    license: "MIT",
    author: { name: "Demo", github: "demo" },
    entry: {
      readme: "README.md",
      copyPayload: "skill.md",
      downloadType: "github_release",
    },
  };

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/openshelf.json")) {
      return new Response(JSON.stringify(remoteManifest), { status: 200 });
    }
    if (url.endsWith("/README.md")) {
      return new Response("# Remote Skill\n\nWorks nicely.", { status: 200 });
    }
    if (url.endsWith("/skill.md")) {
      return new Response("System prompt text", { status: 200 });
    }
    if (url === "https://api.github.com/repos/demo/skill") {
      return new Response(JSON.stringify({ stargazers_count: 315 }), { status: 200 });
    }
    if (url === "https://api.github.com/repos/demo/skill/releases/latest") {
      return new Response(
        JSON.stringify({ html_url: "https://github.com/demo/skill/releases/tag/v1.2.0" }),
        { status: 200 }
      );
    }
    return new Response("Not Found", { status: 404 });
  };

  const index: RegistryIndex = {
    schemaVersion: 1,
    updatedAt: "2026-11-30T00:00:00Z",
    entries: [
      { slug: "remote-skill", source: "github", repo: "demo/skill", status: "approved" },
      { slug: "remote-skill-dup", source: "github", repo: "demo/skill", status: "approved" },
    ],
  };

  const result = await syncRegistry(index, {
    rootDir: path.resolve(process.cwd()),
    fetchImpl: mockFetch,
  });

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].stars, 315);
  assert.equal(
    result.items[0].downloadUrl,
    "https://github.com/demo/skill/releases/tag/v1.2.0"
  );
  assert.equal(result.errors.length, 1);
  assert.ok(result.errors[0].includes("重複的資源 ID"));
});
