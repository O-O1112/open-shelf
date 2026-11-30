"use client";

import { Bookmark } from "lucide-react";
import { useAuth } from "@/lib/authClient";

export function BookmarkButton({ slug }: { slug: string }) {
  const { bookmarks, toggleBookmark } = useAuth();
  const saved = bookmarks.has(slug);

  return (
    <button
      type="button"
      onClick={() => toggleBookmark(slug)}
      className={`w-full inline-flex items-center justify-center gap-2 rounded-md border px-4 py-2 text-xs font-medium transition ${
        saved
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
          : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      }`}
    >
      <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
      <span>{saved ? "已收藏此資源" : "加入個人收藏"}</span>
    </button>
  );
}
