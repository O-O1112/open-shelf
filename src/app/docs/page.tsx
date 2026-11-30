import Link from "next/link";
import { ArrowRight, GitBranch, ShieldCheck } from "lucide-react";

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">OpenShelf 上架與協定規範</h1>
        <p className="text-sm text-slate-400">
          OpenShelf 借鏡 AstroBox 的分散式倉庫設計：創作者保留完整 Repo 與 Release 控制權，網站只作為輕量索引與展示層。
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-hairline bg-surface p-5 space-y-2">
          <div className="flex items-center gap-2 text-sky-400 font-semibold text-sm">
            <GitBranch className="h-4 w-4" />
            1. 在自己的 Repo 放進清單檔
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            在公開 GitHub Repo 根目錄加入 <code className="font-mono text-slate-200">openshelf.json</code> 與{" "}
            <code className="font-mono text-slate-200">README.md</code>，可選填{" "}
            <code className="font-mono text-slate-200">copyPayload</code> 讓開發者一鍵複製程式碼或 Prompt。
          </p>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
            <ShieldCheck className="h-4 w-4" />
            2. PR 自動驗證並部署至 Pages
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            使用 <code className="font-mono text-slate-200">/submit</code> 檢查通過後發 PR 修改{" "}
            <code className="font-mono text-slate-200">registry/index.json</code>；合併後 GitHub Actions 會定時同步並更新靜態市集。
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-hairline bg-surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-white">四大資源分類規範</h2>
        <ul className="space-y-2.5 text-sm text-slate-300">
          <li>
            <span className="font-mono text-sky-300">code</span>：函式庫、React Hook、全棧樣板、設定檔或工具腳本。
          </li>
          <li>
            <span className="font-mono text-violet-300">prompt</span>：System Prompt、Agent Skill、自動化工作流指令集。
          </li>
          <li>
            <span className="font-mono text-emerald-300">asset</span>：SVG 圖標、UI Kit、字體配置、音效或視覺素材。
          </li>
          <li>
            <span className="font-mono text-amber-300">app</span>：CLI 工具、桌面小程式、瀏覽器擴充功能或各平台應用。
          </li>
        </ul>
      </section>

      <div>
        <Link
          href="/submit"
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition"
        >
          立即前往檢查你的 GitHub Repo
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
