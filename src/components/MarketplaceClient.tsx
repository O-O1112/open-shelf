"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Copy, Search, Star } from "lucide-react";
import type { CatalogItem, ResourceCategory } from "@/lib/types";
import { CATEGORY_META } from "@/lib/catalog";
import { useAuth } from "@/lib/authClient";

const CATEGORY_TABS: Array<{ key: "all" | ResourceCategory; label: string }> = [
  { key: "all", label: "全部" },
  { key: "code", label: "Code 程式碼" },
  { key: "prompt", label: "Prompt 指令" },
  { key: "asset", label: "Asset 素材" },
  { key: "app", label: "App 應用程式" },
];

export function MarketplaceClient({ items }: { items: CatalogItem[] }) {
  const { bookmarks, toggleBookmark } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ResourceCategory>("all");
  const [onlySaved, setOnlySaved] = useState(false);
  const [sortBy, setSortBy] = useState<"stars" | "featured" | "name">("featured");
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
      if (onlySaved && !bookmarks.has(item.slug)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.repo.toLowerCase().includes(q) ||
        item.authorGithub.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "stars") return b.stars - a.stars;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.stars - a.stars;
    });
  }, [items, category, onlySaved, bookmarks, query, sortBy]);

  async function handleQuickCopy(item: CatalogItem) {
    const text = item.copyPayload ?? `git clone ${item.repoUrl}.git`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlug(item.slug);
      setTimeout(() => setCopiedSlug((prev) => (prev === item.slug ? null : prev)), 1800);
    } catch {
      setCopiedSlug(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Compact Directory Header & Search */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            開源資源目錄
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            直接同步各作者公開 GitHub Repo 的程式碼、指令、圖標素材與應用工具（共 {items.length} 項）。
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋名稱、標籤、owner/repo..."
            className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-12 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-zinc-900 dark:focus:border-zinc-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
            ⌘K
          </kbd>
        </div>
      </section>

      {/* Filters & Sort */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.key && !onlySaved;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setCategory(tab.key);
                  setOnlySaved(false);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium border transition ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOnlySaved((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium border transition ${
              onlySaved
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            <span>已收藏 ({bookmarks.size})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span>排序：</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "stars" | "featured" | "name")}
            className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-zinc-800 dark:text-zinc-200 focus:outline-none"
          >
            <option value="featured">推薦優先</option>
            <option value="stars">GitHub Stars</option>
            <option value="name">名稱 A–Z</option>
          </select>
        </div>
      </section>

      {/* Clean Directory Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 py-14 text-center space-y-2">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">沒有符合條件的項目</p>
          <p className="text-xs text-zinc-500">試著更換搜尋條件，或到「提交上架」登錄你的公開倉庫。</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const meta = CATEGORY_META[item.category];
            const isCopied = copiedSlug === item.slug;
            const isSaved = bookmarks.has(item.slug);
            return (
              <article
                key={item.slug}
                className="flex flex-col justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 space-y-4 hover:border-zinc-400 dark:hover:border-zinc-600 transition"
              >
                <div className="space-y-3">
                  {/* Meta Top Row */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-mono">
                      <span className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                        {meta.label}
                      </span>
                      <span className="text-zinc-500">v{item.version}</span>
                      <span className="text-zinc-400">·</span>
                      <span className="text-zinc-500">{item.license}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        <Star className="h-3.5 w-3.5 text-zinc-500" />
                        {item.stars.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.slug)}
                        title={isSaved ? "取消收藏" : "收藏"}
                        className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
                      >
                        <Bookmark
                          className={`h-4 w-4 ${
                            isSaved ? "fill-zinc-900 text-zinc-900 dark:fill-zinc-100 dark:text-zinc-100" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Title & Summary */}
                  <div className="space-y-1">
                    <Link
                      href={`/r/${item.slug}`}
                      className="block text-base font-semibold text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4 line-clamp-1"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {item.summary}
                    </p>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-zinc-100 dark:bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Author + Actions */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
                  <Link
                    href={`/u?user=${encodeURIComponent(item.authorGithub)}`}
                    className="inline-flex items-center gap-2 min-w-0 hover:opacity-80 transition"
                  >
                    <img
                      src={item.authorAvatarUrl}
                      alt={item.authorGithub}
                      className="h-5 w-5 rounded-full border border-zinc-200 dark:border-zinc-700 shrink-0"
                    />
                    <span className="truncate font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      {item.repo}
                    </span>
                  </Link>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickCopy(item)}
                      className="inline-flex items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                    >
                      {isCopied ? (
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{isCopied ? "已複製" : "複製"}</span>
                    </button>
                    <Link
                      href={`/r/${item.slug}`}
                      className="inline-flex items-center rounded bg-zinc-900 dark:bg-zinc-100 px-2.5 py-1 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
                    >
                      詳情
                    </Link>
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
