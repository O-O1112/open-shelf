"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  GitPullRequest,
  Loader2,
} from "lucide-react";
import { parseGitHubRepoInput, validateManifest } from "@/lib/manifestValidator";
import { getRegistryRepo } from "@/lib/catalog";
import type { OpenShelfManifest } from "@/lib/types";

interface CheckReport {
  repo: string;
  branch: string;
  manifestValid: boolean;
  readmeExists: boolean;
  errors: string[];
  warnings: string[];
  manifest: OpenShelfManifest | null;
}

const SAMPLE_MANIFEST = `{
  "schemaVersion": 1,
  "id": "io.github.yourname.awesome-tool",
  "name": "Awesome Tool",
  "summary": "一句話介紹這個開源工具、Prompt 或設計素材。",
  "category": "code",
  "tags": ["typescript", "utility"],
  "version": "1.0.0",
  "license": "MIT",
  "author": {
    "name": "Your Name",
    "github": "yourname"
  },
  "entry": {
    "readme": "README.md",
    "cover": "media/cover.png",
    "copyPayload": "snippet.ts",
    "downloadType": "repo_zip"
  }
}`;

export default function SubmitPage() {
  const [repoInput, setRepoInput] = useState("");
  const [branch, setBranch] = useState("main");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CheckReport | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const registryRepo = getRegistryRepo();

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseGitHubRepoInput(repoInput);
    if (!parsed) {
      setReport({
        repo: repoInput,
        branch,
        manifestValid: false,
        readmeExists: false,
        errors: ["請輸入合法的 GitHub Repo 網址或 owner/repo（例如 O-O1112/open-shelf）"],
        warnings: [],
        manifest: null,
      });
      return;
    }

    setLoading(true);
    setReport(null);
    const fullRepo = `${parsed.owner}/${parsed.repo}`;
    const cleanBranch = branch.trim() || "main";

    try {
      const manifestUrl = `https://raw.githubusercontent.com/${fullRepo}/${cleanBranch}/openshelf.json`;
      const res = await fetch(manifestUrl);
      if (!res.ok) {
        setReport({
          repo: fullRepo,
          branch: cleanBranch,
          manifestValid: false,
          readmeExists: false,
          errors: [`在 ${fullRepo} (${cleanBranch}) 找不到 openshelf.json（HTTP ${res.status}）`],
          warnings: [],
          manifest: null,
        });
        return;
      }

      const rawJson = await res.json();
      const checked = validateManifest(rawJson);
      let readmeExists = false;

      if (checked.manifest) {
        const readmeUrl = `https://raw.githubusercontent.com/${fullRepo}/${cleanBranch}/${checked.manifest.entry.readme}`;
        const readmeRes = await fetch(readmeUrl, { method: "GET" });
        readmeExists = readmeRes.ok;
        if (!readmeExists) {
          checked.errors.push(`找不到指定的說明檔：${checked.manifest.entry.readme}`);
        }
      }

      setReport({
        repo: fullRepo,
        branch: cleanBranch,
        manifestValid: checked.valid && readmeExists,
        readmeExists,
        errors: checked.errors,
        warnings: checked.warnings,
        manifest: checked.manifest,
      });
    } catch (err) {
      setReport({
        repo: fullRepo,
        branch: cleanBranch,
        manifestValid: false,
        readmeExists: false,
        errors: [
          `無法讀取遠端 Repo：${err instanceof Error ? err.message : "請確認 Repo 為公開狀態"}`,
        ],
        warnings: [],
        manifest: null,
      });
    } finally {
      setLoading(false);
    }
  }

  const registryEntryJson = report?.manifest
    ? JSON.stringify(
        {
          slug: report.manifest.id.split(".").pop() || "resource-slug",
          source: "github",
          repo: report.repo,
          branch: report.branch,
          status: "approved",
          featured: false,
        },
        null,
        2
      )
    : "";

  const prEditUrl = `https://github.com/${registryRepo}/edit/main/registry/index.json`;

  async function copyText(text: string, setter: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch {
      setter(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">提交資源至 OpenShelf</h1>
        <p className="text-sm text-slate-400">
          比照 AstroBox 機制：資源檔案保留在你自己的 GitHub Repository，通過瀏覽器預檢後送出 Pull Request 修改{" "}
          <code className="font-mono text-sky-300">registry/index.json</code> 即可自動上架。
        </p>
      </div>

      {/* Step 1: Repo Checker */}
      <form
        onSubmit={runCheck}
        className="rounded-2xl border border-hairline bg-surface p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-3 space-y-1.5">
            <label className="text-xs font-medium text-slate-300">公開 GitHub Repo 網址</label>
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="例如 https://github.com/owner/repo 或 owner/repo"
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">分支</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              className="w-full rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{loading ? "正在讀取遠端 openshelf.json..." : "一鍵檢查 Repo 格式"}</span>
        </button>
      </form>

      {/* Check Report */}
      {report && (
        <section className="rounded-2xl border border-hairline bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            {report.manifestValid ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-emerald-300">
                  驗證通過！可提交至 Registry PR
                </h2>
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-rose-400" />
                <h2 className="text-base font-semibold text-rose-300">檢查未通過，請依提示修正</h2>
              </>
            )}
          </div>

          {report.errors.length > 0 && (
            <ul className="space-y-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 list-disc pl-6">
              {report.errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          )}

          {report.warnings.length > 0 && (
            <ul className="space-y-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 list-disc pl-6">
              {report.warnings.map((warn, idx) => (
                <li key={idx}>{warn}</li>
              ))}
            </ul>
          )}

          {report.manifestValid && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  將下方 JSON 條目加入 <code className="font-mono text-sky-300">registry/index.json</code> 的{" "}
                  <code className="font-mono text-sky-300">entries</code> 陣列：
                </span>
                <button
                  type="button"
                  onClick={() => copyText(registryEntryJson, setCopiedJson)}
                  className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedJson ? "已複製" : "複製 JSON"}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-hairline bg-[#080C15] p-4 font-mono text-xs text-emerald-300">
                <code>{registryEntryJson}</code>
              </pre>
              <a
                href={prEditUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-300 transition"
              >
                <GitPullRequest className="h-4 w-4" />
                前往 GitHub 提交 Pull Request
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </section>
      )}

      {/* Template Generator */}
      <section className="rounded-2xl border border-hairline bg-surface p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-white">還沒有 openshelf.json？複製此範本放到你的 Repo 根目錄</h2>
          </div>
          <button
            type="button"
            onClick={() => copyText(SAMPLE_MANIFEST, setCopiedTemplate)}
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1 text-xs text-slate-300 hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedTemplate ? "已複製" : "複製範本"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-xl border border-hairline bg-[#080C15] p-4 font-mono text-xs text-slate-300">
          <code>{SAMPLE_MANIFEST}</code>
        </pre>
      </section>
    </div>
  );
}
