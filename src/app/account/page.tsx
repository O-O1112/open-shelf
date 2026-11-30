"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, GitPullRequest, Github, Save, Terminal } from "lucide-react";
import { useAuth, type SubmissionRecord } from "@/lib/authClient";
import { getCatalogItems } from "@/lib/catalog";

export default function AccountPage() {
  const {
    apiConfigured,
    user,
    loading,
    bookmarks,
    loginWithGitHub,
    updateProfile,
    fetchSubmissions,
  } = useAuth();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [sponsorUrl, setSponsorUrl] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  const allItems = getCatalogItems();
  const savedItems = allItems.filter((item) => bookmarks.has(item.slug));

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setBio(user.bio);
    setSponsorUrl(user.sponsorUrl);
    fetchSubmissions().then(setSubmissions);
  }, [user, fetchSubmissions]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    try {
      await updateProfile({ name, bio, sponsorUrl });
      setSaveMessage("個人資料已更新並同步至 Cloudflare D1");
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : "儲存失敗");
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">帳號中心</h1>
          <p className="text-xs text-zinc-500 mt-1">
            管理 GitHub OAuth 帳號、跨裝置收藏與自動投稿 PR 紀錄。
          </p>
        </div>
        {user && (
          <Link
            href={`/u?user=${encodeURIComponent(user.login)}`}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            查看公開創作者主頁 →
          </Link>
        )}
      </div>

      {!apiConfigured && (
        <section className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#111113] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <Terminal className="h-4 w-4" />
            <span>連結你的 Cloudflare Worker 啟用完整帳號系統</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            帳號認證、D1 跨裝置收藏與自動 PR 後端程式碼已建於專案的{" "}
            <code className="font-mono text-zinc-800 dark:text-zinc-200">worker/</code>{" "}
            目錄。完成下列 3 步部署後，將產生的 Worker 網址寫入 GitHub Repo Variables（
            <code className="font-mono">NEXT_PUBLIC_API_URL</code>）即可啟用 GitHub 登入：
          </p>
          <pre className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3.5 font-mono text-xs text-zinc-800 dark:text-zinc-200">
            <code>{`cd worker && npm install
npx wrangler d1 create openshelf-db   # 將 database_id 填入 wrangler.toml
npx wrangler d1 migrations apply openshelf-db --remote
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TOKEN_ENCRYPTION_KEY
npx wrangler deploy`}</code>
          </pre>
        </section>
      )}

      {apiConfigured && !loading && !user && (
        <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              使用 GitHub 帳號登入 OpenShelf
            </h2>
            <p className="text-xs text-zinc-500">
              登入後可同步個人收藏至 Cloudflare D1、設定贊助連結，並於提交頁一鍵自動發 PR。
            </p>
          </div>
          <button
            type="button"
            onClick={loginWithGitHub}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 shrink-0"
          >
            <Github className="h-4 w-4" />
            <span>GitHub 登入</span>
          </button>
        </section>
      )}

      {user && (
        <form
          onSubmit={handleSave}
          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4"
        >
          <div className="flex items-center gap-3 pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <img src={user.avatarUrl} alt={user.login} className="h-11 w-11 rounded-full" />
            <div>
              <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {user.name}
              </div>
              <div className="font-mono text-xs text-zinc-500">@{user.login}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">顯示名稱</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                贊助連結 (https://，選填)
              </label>
              <input
                type="url"
                value={sponsorUrl}
                onChange={(e) => setSponsorUrl(e.target.value)}
                placeholder="https://github.com/sponsors/..."
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">個人簡介</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-zinc-900"
            >
              <Save className="h-3.5 w-3.5" />
              儲存設定
            </button>
            {saveMessage && <span className="text-xs text-zinc-600 dark:text-zinc-400">{saveMessage}</span>}
          </div>
        </form>
      )}

      {/* Bookmarks Section */}
      <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          <Bookmark className="h-4 w-4" />
          <span>我的收藏清單 ({savedItems.length})</span>
        </div>
        {savedItems.length === 0 ? (
          <p className="text-xs text-zinc-500">尚未收藏任何資源，可以在目錄卡片點擊右上角書籤圖示加入。</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {savedItems.map((item) => (
              <li key={item.slug} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <Link href={`/r/${item.slug}`} className="font-medium hover:underline">
                    {item.name}
                  </Link>
                  <span className="ml-2 font-mono text-xs text-zinc-500">{item.repo}</span>
                </div>
                <Link
                  href={`/r/${item.slug}`}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  查看
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Submissions Section */}
      {user && (
        <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            <GitPullRequest className="h-4 w-4" />
            <span>我的自動投稿 PR 紀錄 ({submissions.length})</span>
          </div>
          {submissions.length === 0 ? (
            <p className="text-xs text-zinc-500">尚無投稿紀錄。</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
              {submissions.map((sub) => (
                <li key={sub.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-medium">{sub.repo}</span>
                    <span className="ml-2 text-zinc-500">({sub.branch})</span>
                  </div>
                  <a
                    href={sub.pr_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    查看 PR <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
