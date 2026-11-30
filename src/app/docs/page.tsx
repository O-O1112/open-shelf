import Link from "next/link";
import { ArrowRight, GitBranch, ShieldCheck, UserCheck } from "lucide-react";

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-7">
      <div className="space-y-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">上架與系統架構規範</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          OpenShelf 採 GitHub Pages 靜態目錄前端 + Cloudflare Workers &amp; D1 帳號與自動投稿後端。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <GitBranch className="h-4 w-4 text-zinc-500" />
            <span>1. 準備 openshelf.json</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            在公開 GitHub Repo 根目錄加入 <code className="font-mono">openshelf.json</code> 與{" "}
            <code className="font-mono">README.md</code>，檔案與 Release 留在原作者帳號底下。
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <UserCheck className="h-4 w-4 text-zinc-500" />
            <span>2. 登入帳號自動送審</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            透過 Cloudflare Worker 的 GitHub OAuth 登入後，在投稿頁檢查通過即可一鍵自動建立 Registry PR。
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-zinc-500" />
            <span>3. CI 驗證與同步發布</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            PR 合併進 <code className="font-mono">main</code> 後由 GitHub Actions 驗證格式、抓取真實 Stars 與 Release 並重新發布。
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">四大資源分類</h2>
        <ul className="space-y-2 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 font-mono">
          <li>code   — 函式庫、Hooks、全棧模板與腳本工具</li>
          <li>prompt — System Prompt、Agent Skills 與工作流規則</li>
          <li>asset  — SVG 圖標、UI Kit 與設計素材</li>
          <li>app    — CLI 工具、桌面程式、擴充功能與穿戴應用</li>
        </ul>
      </section>

      <div>
        <Link
          href="/submit"
          className="inline-flex items-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
        >
          前往提交 GitHub Repo <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
