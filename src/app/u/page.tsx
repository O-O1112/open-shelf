"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Heart, Star } from "lucide-react";
import { getApiBaseUrl, getCatalogItems, CATEGORY_META } from "@/lib/catalog";

interface RemoteCreatorProfile {
  login: string;
  name: string;
  avatar_url: string;
  bio: string;
  sponsor_url: string;
}

function CreatorProfileContent() {
  const searchParams = useSearchParams();
  const handle = (searchParams.get("user") || "").trim();
  const [profile, setProfile] = useState<RemoteCreatorProfile | null>(null);

  const items = getCatalogItems().filter(
    (item) => item.authorGithub.toLowerCase() === handle.toLowerCase()
  );

  useEffect(() => {
    const api = getApiBaseUrl();
    if (!api || !handle) return;
    fetch(`${api}/api/users/${encodeURIComponent(handle)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: RemoteCreatorProfile } | null) => {
        if (data?.user) setProfile(data.user);
      })
      .catch(() => null);
  }, [handle]);

  if (!handle) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 text-center text-sm text-zinc-500">
        未指定創作者帳號，請從資源卡片點擊創作者連結進入。
      </div>
    );
  }

  const displayName = profile?.name || items[0]?.authorName || handle;
  const avatarUrl =
    profile?.avatar_url || items[0]?.authorAvatarUrl || `https://avatars.githubusercontent.com/${handle}?s=96`;
  const sponsorUrl = profile?.sponsor_url || items.find((i) => i.sponsorUrl)?.sponsorUrl || null;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={avatarUrl}
            alt={handle}
            className="h-14 w-14 rounded-full border border-zinc-200 dark:border-zinc-700"
          />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{displayName}</h1>
            <a
              href={`https://github.com/${handle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500 hover:underline"
            >
              @{handle} <ExternalLink className="h-3 w-3" />
            </a>
            {profile?.bio && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-1">{profile.bio}</p>
            )}
          </div>
        </div>

        {sponsorUrl && (
          <a
            href={sponsorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Heart className="h-3.5 w-3.5" />
            贊助創作者
          </a>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          已收錄資源 ({items.length})
        </h2>
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-xs text-zinc-500">
            此帳號尚無收錄於 OpenShelf 的公開資源。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.map((item) => (
              <Link
                key={item.slug}
                href={`/r/${item.slug}`}
                className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-4 hover:border-zinc-400 dark:hover:border-zinc-600 transition space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>{CATEGORY_META[item.category].label}</span>
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5" /> {item.stars.toLocaleString()}
                  </span>
                </div>
                <div className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.name}
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {item.summary}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-xs text-zinc-500">載入創作者資料中...</div>
      }
    >
      <CreatorProfileContent />
    </Suspense>
  );
}
