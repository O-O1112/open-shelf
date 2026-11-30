"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AppWindow,
  Check,
  Code2,
  Copy,
  Layers,
  Package,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import type { CatalogItem, ResourceCategory } from "@/lib/types";
import { CATEGORY_META, withBasePath } from "@/lib/catalog";

const CATEGORY_OPTIONS: Array<{
  key: "all" | ResourceCategory;
  label: string;
  icon: typeof Layers;
}> = [
  { key: "all", label: "全部資源", icon: Layers },
  { key: "code", label: "Code 程式碼", icon: Code2 },
  { key: "prompt", label: "Prompt 指令", icon: Sparkles },
  { key: "asset", label: "Asset 素材", icon: Package },
  { key: "app", label: "App 工具", icon: AppWindow },
];

export function MarketplaceClient({ items }: { items: CatalogItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ResourceCategory>("all");
  const [sortBy, setSortBy] = useState<"featured" | "stars" | "name">("featured");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.repo.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "stars") return b.stars - a.stars;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.stars - a.stars;
    });
  }, [items, category, query, sortBy]);

  async function handleQuickCopy(item: CatalogItem) {
    const textToCopy = item.copyPayload ?? `git clone ${item.repoUrl}.git`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedSlug(item.slug);
      setTimeout(() => setCopiedSlug((prev) => (prev === item.slug ? null : prev)), 1800);
    } catch {
      setCopiedSlug(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      {/* Hero & Search */}
      <section className="text-center space-y-5 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1 text-xs font-mono text-slate-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          GitHub-backed Registry · 已收錄 {items.length} 項公開開源資源
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          開發者資源與開源作品市集
        </h1>
        <p className="text-sm sm:text-base text-slate-400">
          所有程式碼、AI 指令、設計素材與工具皆託管於原作者 GitHub，透過協定檢查與 CI 自動同步上架。
        </p>

        <div className="relative max-w-xl mx-auto">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋資源名稱、標籤、GitHub Repo..."
            className="w-full rounded-xl border border-hairline bg-surface pl-11 pr-16 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400/70 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
          />
          <kbd className="hidden sm:inline-block absolute right-3.5 top-1/2 -translate-y-1/2 rounded border border-hairline bg-canvas px-2 py-0.5 font-mono text-[11px] text-slate-400">
            ⌘K
          </kbd>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hairline pb-5">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = category === opt.key;
            const activeStyle =
              opt.key === "all"
                ? "border-sky-400 bg-sky-400/15 text-sky-300"
                : CATEGORY_META[opt.key].tabActiveClass;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCategory(opt.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                  active
                    ? activeStyle
                    : "border-hairline bg-surface text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>排序：</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "featured" | "stars" | "name")}
            className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="featured">精選優先</option>
            <option value="stars">最多 GitHub Stars</option>
            <option value="name">名稱排序</option>
          </select>
        </div>
      </section>

      {/* Bento Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-hairline bg-surface/50 py-16 text-center space-y-3">
          <p className="text-slate-300 font-medium">找不到符合條件的資源</p>
          <p className="text-xs text-slate-500">試試清除關鍵字，或前往提交頁加入新的 GitHub Repo。</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const meta = CATEGORY_META[item.category];
            const isCopied = copiedSlug === item.slug;
            return (
              <article
                key={item.slug}
                className="group flex flex-col rounded-2xl border border-hairline bg-surface overflow-hidden hover:border-slate-700 hover:bg-elevated/80 transition"
              >
                <Link href={`/r/${item.slug}`} className="block aspect-[16/9] bg-[#080C15] overflow-hidden border-b border-hairline">
                  {item.coverUrl ? (
                    <img
                      src={withBasePath(item.coverUrl)}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center font-mono text-xs text-slate-600">
                      {item.repo}
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-slate-400 border border-hairline">
                        v{item.version}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-300">
                      <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400/30" />
                      {item.stars}
                    </span>
                  </div>

                  <div className="space-y-1 flex-1">
                    <Link href={`/r/${item.slug}`} className="block">
                      <h2 className="text-base font-semibold text-white group-hover:text-sky-300 transition line-clamp-1">
                        {item.name}
                      </h2>
                    </Link>
                    <p className="text-xs leading-relaxed text-slate-400 line-clamp-2">
                      {item.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-canvas/80 px-2 py-0.5 font-mono text-[11px] text-slate-400 border border-hairline"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-slate-500">
                      {item.repo}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleQuickCopy(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition"
                        title={item.copyPayload ? "複製資源片段" : "複製 git clone 指令"}
                      >
                        {isCopied ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{isCopied ? "Copied" : "Copy"}</span>
                      </button>
                      <Link
                        href={`/r/${item.slug}`}
                        className="inline-flex items-center rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition"
                      >
                        Get
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
