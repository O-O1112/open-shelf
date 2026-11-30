import test from "node:test";
import assert from "node:assert/strict";
import {
  isSafeCoverPath,
  isSafeHttpsUrl,
  isSafeRepoRelativePath,
  parseGitHubRepoInput,
  validateManifest,
} from "../src/lib/manifestValidator.ts";
import { renderSafeMarkdown } from "../src/lib/markdown.ts";

const VALID_BASE = {
  schemaVersion: 1,
  id: "io.github.alice.code-tool",
  name: "Code Tool",
  summary: "A fast static utility for TypeScript repositories.",
  category: "code",
  tags: ["typescript", "cli"],
  version: "1.0.0",
  license: "MIT",
  author: {
    name: "Alice",
    github: "alice-dev",
    sponsorUrl: "https://github.com/sponsors/alice-dev",
  },
  entry: {
    readme: "README.md",
    cover: "media/cover.png",
    copyPayload: "snippet.ts",
    downloadType: "github_release",
  },
};

test("validateManifest accepts a compliant openshelf.json", () => {
  const result = validateManifest(VALID_BASE);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.manifest?.id, "io.github.alice.code-tool");
});

test("validateManifest rejects traversal paths and unsafe URLs", () => {
  const bad = {
    ...VALID_BASE,
    author: { ...VALID_BASE.author, sponsorUrl: "javascript:alert(1)" },
    entry: {
      readme: "../secret.md",
      cover: "javascript:alert(1)",
      downloadType: "external_url",
      externalUrl: "http://insecure.example.com/file.zip",
    },
  };
  const result = validateManifest(bad);
  assert.equal(result.valid, false);
  assert.ok(result.errors.length >= 4);
});

test("parseGitHubRepoInput supports owner/repo and full GitHub URLs", () => {
  assert.deepEqual(parseGitHubRepoInput("O-O1112/open-shelf"), {
    owner: "O-O1112",
    repo: "open-shelf",
  });
  assert.deepEqual(parseGitHubRepoInput("https://github.com/O-O1112/open-shelf/tree/main"), {
    owner: "O-O1112",
    repo: "open-shelf",
  });
  assert.equal(parseGitHubRepoInput("https://evil.example.com/O-O1112/open-shelf"), null);
});

test("path & URL security helpers enforce safe boundaries", () => {
  assert.equal(isSafeHttpsUrl("https://github.com/a/b"), true);
  assert.equal(isSafeHttpsUrl("http://github.com/a/b"), false);
  assert.equal(isSafeRepoRelativePath("prompts/system.md"), true);
  assert.equal(isSafeRepoRelativePath("../../etc/passwd"), false);
  assert.equal(isSafeCoverPath("media/cover.png"), true);
  assert.equal(isSafeCoverPath("https://example.com/cover.png"), true);
  assert.equal(isSafeCoverPath("/covers/../secrets.png"), false);
});

test("renderSafeMarkdown escapes raw script tags and javascript links", () => {
  const html = renderSafeMarkdown('# Hello <script>alert(1)</script>\n\n[click](javascript:alert(1))');
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("javascript:"), false);
  assert.equal(html.includes("&lt;script&gt;"), true);
});
