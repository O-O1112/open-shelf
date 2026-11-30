"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCode2,
  GitPullRequest,
  Github,
  Loader2,
} from "lucide-react";
import { parseGitHubRepoInput, validateManifest } from "@/lib/manifestValidator";
import { getRegistryRepo } from "@/lib/catalog";
import { useAuth } from "@/lib/authClient";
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
  "summary": "簡述此開源工具、Prompt 或設計素材的實際用途。",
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
    "copyPayload": "snippet.ts",
    "downloadType": "repo_zip"
  }
}`;

export default function SubmitPage() {
  const { apiConfigured, user, loginWithGitHub, submitAutoPr } = useAuth();
  const [repoInput, setRepoInput] = useState("");
  const [branch, setBranch] = useState("main");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CheckReport | null>(null);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [autoPrUrl, setAutoPrUrl] = useState<string | null>(null);
  const [autoPrError, setAutoPrError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  const registryRepo = getRegistryRepo();

  async function runCheck(e: React.FormEvent) {
    e.preventDefault();
    setAutoPrUrl(null);
    setAutoPrError(null);

    const parsed = parseGitHubRepoInput(repoInput);
    if (!parsed) {
      setReport({
        repo: repoInput,
        branch,
        manifestValid: false,
        readmeExists: false,
        errors: ["請輸入合法的 GitHub Repo 網址或 owner/repo（例如 O-O1112/band-notes）"],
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

  async function handleAutoPr() {
    if (!report?.manifestValid) return;
    setAutoSubmitting(true);
    setAutoPrError(null);
    try {
      const created = await submitAutoPr(report.repo, report.branch);
      setAutoPrUrl(created.prUrl);
    } catch (err) {
      setAutoPrError(err instanceof Error ? err.message : "送出失敗");
    } finally {
      setAutoSubmitting(false);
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
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">提交資源上架</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          資源本體保留在作者 GitHub 倉庫；通過格式檢驗後，已登入者可直接一鍵送出 Pull Request 至{" "}
          <code className="font-mono text-zinc-800 dark:text-zinc-200">{registryRepo}</code>。
        </p>
      </div>

      {/* Repo Checker */}
      <form
        onSubmit={runCheck}
        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-3 space-y-1">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              公開 GitHub Repo 網址
            </label>
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="https://github.com/owner/repo 或 owner/repo"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:border-zinc-900 dark:focus:border-zinc-400 focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">分支</label>
            <input
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:border-zinc-900 dark:focus:border-zinc-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{loading ? "讀取遠端 openshelf.json..." : "檢查 Repo 格式"}</span>
        </button>
      </form>

      {/* Check Result */}
      {report && (
        <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
          <div className="flex items-center gap-2">
            {report.manifestValid ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  驗證通過，可以提交上架
                </h2>
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                <h2 className="text-sm font-semibold text-red-700 dark:text-red-400">
                  檢查未通過，請依提示修正
                </h2>
              </>
            )}
          </div>

          {report.errors.length > 0 && (
            <ul className="space-y-1 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300 list-disc pl-6">
              {report.errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          )}

          {report.manifestValid && (
            <div className="space-y-4 pt-1">
              {/* Auto PR via Logged-in Account */}
              <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-4 space-y-3">
                <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  方式 1：使用帳號一鍵自動送出 Pull Request
                </div>

                {user ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleAutoPr}
                      disabled={autoSubmitting}
                      className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition"
                    >
                      {autoSubmitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <GitPullRequest className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {autoSubmitting ? "正在自動 Fork 並送出 PR..." : `以 @${user.login} 自動送出 PR`}
                      </span>
                    </button>

                    {autoPrUrl && (
                      <div className="text-xs text-emerald-700 dark:text-emerald-400">
                        已成功建立 Pull Request：{" "}
                        <a
                          href={autoPrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline font-mono"
                        >
                          {autoPrUrl}
                        </a>
                      </div>
                    )}
                    {autoPrError && (
                      <div className="text-xs text-red-600 dark:text-red-400">{autoPrError}</div>
                    )}
                  </div>
                ) : apiConfigured ? (
                  <button
                    type="button"
                    onClick={loginWithGitHub}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 transition"
                  >
                    <Github className="h-3.5 w-3.5" />
                    登入 GitHub 帳號啟用自動送審
                  </button>
                ) : (
                  <p className="text-xs text-zinc-500">
                    尚未設定 Cloudflare Worker API URL（請先完成 Worker 部署，或改用下方手動 PR）。
                  </p>
                )}
              </div>

              {/* Manual PR fallback */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                  <span>方式 2：手動將以下條目加入 registry/index.json</span>
                  <button
                    type="button"
                    onClick={() => copyText(registryEntryJson, setCopiedJson)}
                    className="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 text-xs"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedJson ? "已複製" : "複製 JSON"}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5 font-mono text-xs text-zinc-800 dark:text-zinc-200">
                  <code>{registryEntryJson}</code>
                </pre>
                <a
                  href={prEditUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  前往 GitHub 編輯 registry/index.json <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Template */}
      <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <FileCode2 className="h-4 w-4 text-zinc-500" />
            <span>openshelf.json 範本（放於你的 Repo 根目錄）</span>
          </div>
          <button
            type="button"
            onClick={() => copyText(SAMPLE_MANIFEST, setCopiedTemplate)}
            className="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-xs text-zinc-700 dark:text-zinc-300"
          >
            <Copy className="h-3 w-3" />
            {copiedTemplate ? "已複製" : "複製範本"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs text-zinc-800 dark:text-zinc-200">
          <code>{SAMPLE_MANIFEST}</code>
        </pre>
      </section>
    </div>
  );
}
