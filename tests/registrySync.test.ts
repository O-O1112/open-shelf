import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { RegistryIndex } from "../src/lib/types.ts";
import { syncRegistry } from "../src/lib/registrySync.ts";

test("syncRegistry loads local manifest fixture and skips suspended items", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "openshelf-test-"));
  try {
    const pkgDir = path.join(tmpDir, "pkg");
    await fs.mkdir(pkgDir, { recursive: true });
    await fs.writeFile(
      path.join(pkgDir, "openshelf.json"),
      JSON.stringify({
        schemaVersion: 1,
        id: "io.github.test.local-pkg",
        name: "Local Fixture",
        summary: "Minimal local fixture for registry sync verification.",
        category: "code",
        tags: ["fixture", "test"],
        version: "1.0.0",
        license: "MIT",
        author: { name: "Tester", github: "tester" },
        entry: { readme: "README.md", copyPayload: "index.ts", downloadType: "repo_zip" },
      })
    );
    await fs.writeFile(path.join(pkgDir, "README.md"), "# Local Fixture\n\nOK.");
    await fs.writeFile(path.join(pkgDir, "index.ts"), "export const ok = true;\n");

    const index: RegistryIndex = {
      schemaVersion: 1,
      updatedAt: "2026-11-30T00:00:00Z",
      entries: [
        {
          slug: "local-fixture",
          source: "local",
          localPath: "pkg",
          repo: "tester/local-fixture",
          branch: "main",
          status: "approved",
          featured: true,
          starsOverride: 42,
        },
        {
          slug: "suspended-item",
          source: "local",
          localPath: "non-existent",
          repo: "tester/suspended",
          status: "suspended",
        },
      ],
    };

    const result = await syncRegistry(index, { rootDir: tmpDir });
    assert.deepEqual(result.errors, []);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].slug, "local-fixture");
    assert.equal(result.items[0].stars, 42);
    assert.ok(result.items[0].copyPayload?.includes("export const ok = true"));
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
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
    rootDir: process.cwd(),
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
