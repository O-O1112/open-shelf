import { validateManifest } from "../../src/lib/manifestValidator.ts";

interface GitHubPrArgs {
  token: string;
  userLogin: string;
  registryRepo: string;
  targetRepo: string;
  targetBranch: string;
}

function ghHeaders(token: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "OpenShelf-Worker",
    "Content-Type": "application/json",
  };
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function createSubmissionPr(args: GitHubPrArgs): Promise<{ prUrl: string; slug: string }> {
  const { token, userLogin, registryRepo, targetRepo, targetBranch } = args;
  const manifestRes = await fetch(
    `https://raw.githubusercontent.com/${targetRepo}/${targetBranch}/openshelf.json`
  );
  if (!manifestRes.ok) {
    throw new Error(`找不到 ${targetRepo} (${targetBranch}) 的 openshelf.json`);
  }
  const checked = validateManifest(await manifestRes.json());
  if (!checked.valid || !checked.manifest) {
    throw new Error(`openshelf.json 驗證失敗: ${checked.errors.join("; ")}`);
  }

  const slug = checked.manifest.id.split(".").pop()?.replace(/[^a-z0-9-]/g, "-") || "resource";

  const [regOwner, regName] = registryRepo.split("/");
  const isOwner = userLogin.toLowerCase() === regOwner.toLowerCase();
  let headRepo = registryRepo;

  if (!isOwner) {
    const forkRes = await fetch(`https://api.github.com/repos/${registryRepo}/forks`, {
      method: "POST",
      headers: ghHeaders(token),
      body: JSON.stringify({ default_branch_only: true }),
    });
    if (!forkRes.ok) {
      throw new Error(`建立 Registry Fork 失敗 (HTTP ${forkRes.status})`);
    }
    const forkJson = (await forkRes.json()) as { full_name: string };
    headRepo = forkJson.full_name;
  }

  const refRes = await fetch(`https://api.github.com/repos/${registryRepo}/git/ref/heads/main`, {
    headers: ghHeaders(token),
  });
  if (!refRes.ok) throw new Error("無法讀取 Registry main 分支");
  const refJson = (await refRes.json()) as { object: { sha: string } };
  const baseSha = refJson.object.sha;

  const newBranch = `submit/${slug}-${Date.now().toString(36)}`;
  let branchCreated = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const createRef = await fetch(`https://api.github.com/repos/${headRepo}/git/refs`, {
      method: "POST",
      headers: ghHeaders(token),
      body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: baseSha }),
    });
    if (createRef.ok) {
      branchCreated = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  if (!branchCreated) {
    throw new Error("無法在目標 Fork 建立投稿分支，請稍後再試");
  }

  const indexRes = await fetch(
    `https://api.github.com/repos/${registryRepo}/contents/registry/index.json?ref=main`,
    { headers: ghHeaders(token) }
  );
  if (!indexRes.ok) throw new Error("無法讀取 registry/index.json");
  const indexFile = (await indexRes.json()) as { content: string; sha: string };
  const currentIndex = JSON.parse(base64ToUtf8(indexFile.content)) as {
    schemaVersion: number;
    updatedAt: string;
    entries: Array<Record<string, unknown>>;
  };

  if (currentIndex.entries.some((e) => e.slug === slug || e.repo === targetRepo)) {
    throw new Error("此 Repo 或 Slug 已存在於 registry/index.json 中");
  }

  currentIndex.updatedAt = new Date().toISOString();
  currentIndex.entries.push({
    slug,
    source: "github",
    repo: targetRepo,
    branch: targetBranch,
    status: "approved",
    featured: false,
  });

  const forkIndexRes = await fetch(
    `https://api.github.com/repos/${headRepo}/contents/registry/index.json?ref=${newBranch}`,
    { headers: ghHeaders(token) }
  );
  const forkIndexSha = forkIndexRes.ok
    ? ((await forkIndexRes.json()) as { sha: string }).sha
    : indexFile.sha;

  const putRes = await fetch(`https://api.github.com/repos/${headRepo}/contents/registry/index.json`, {
    method: "PUT",
    headers: ghHeaders(token),
    body: JSON.stringify({
      message: `Add resource: ${checked.manifest.name} (${targetRepo})`,
      content: utf8ToBase64(JSON.stringify(currentIndex, null, 2) + "\n"),
      sha: forkIndexSha,
      branch: newBranch,
    }),
  });
  if (!putRes.ok) {
    throw new Error(`寫入 Fork 索引檔失敗 (HTTP ${putRes.status})`);
  }

  const prHead = isOwner ? newBranch : `${userLogin}:${newBranch}`;
  const prRes = await fetch(`https://api.github.com/repos/${regOwner}/${regName}/pulls`, {
    method: "POST",
    headers: ghHeaders(token),
    body: JSON.stringify({
      title: `Add resource: ${checked.manifest.name} (${slug})`,
      head: prHead,
      base: "main",
      body: `Submitted by @${userLogin} via OpenShelf.\n\n- Repo: \`${targetRepo}\` (\`${targetBranch}\`)\n- Category: \`${checked.manifest.category}\``,
    }),
  });

  if (!prRes.ok) {
    const errText = await prRes.text();
    throw new Error(`開啟 Pull Request 失敗: ${errText}`);
  }
  const prJson = (await prRes.json()) as { html_url: string };
  return { prUrl: prJson.html_url, slug };
}
