import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Flag,
  Github,
  Heart,
  Scale,
  Star,
} from "lucide-react";
import {
  CATEGORY_META,
  getCatalogItemBySlug,
  getCatalogItems,
  getRegistryRepo,
} from "@/lib/catalog";
import { renderSafeMarkdown } from "@/lib/markdown";
import { CopyCodeBox } from "@/components/CopyCodeBox";
import { BookmarkButton } from "@/components/BookmarkButton";

export function generateStaticParams() {
  return getCatalogItems().map((item) => ({ slug: item.slug }));
}

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getCatalogItemBySlug(slug);
  if (!item) notFound();

  const meta = CATEGORY_META[item.category];
  const readmeHtml = renderSafeMarkdown(item.readmeMarkdown);
  const registryRepo = getRegistryRepo();
  const reportUrl = `https://github.com/${registryRepo}/issues/new?template=report-resource.yml&title=${encodeURIComponent(
    `[Report] ${item.id}`
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回資源目錄
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {item.coverUrl && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 overflow-hidden aspect-[16/9]">
              <img src={item.coverUrl} alt={item.name} className="h-full w-full object-cover" />
            </div>
          )}

          {item.copyPayload && (
            <CopyCodeBox
              code={item.copyPayload}
              label={item.category === "prompt" ? "Prompt 內容" : "快速取用檔案"}
            />
          )}

          <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-6">
            <div
              className="max-w-none text-sm"
              dangerouslySetInnerHTML={{ __html: readmeHtml }}
            />
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 font-mono font-medium text-zinc-700 dark:text-zinc-300">
                {meta.label} · {meta.zhLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-zinc-600 dark:text-zinc-400">
                <Star className="h-3.5 w-3.5" />
                {item.stars.toLocaleString()}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{item.name}</h1>
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.summary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5">
                <div className="text-zinc-500">版本</div>
                <div className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                  v{item.version}
                </div>
              </div>
              <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5">
                <div className="text-zinc-500 flex items-center gap-1">
                  <Scale className="h-3 w-3" /> 授權
                </div>
                <div className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {item.license}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <a
                href={item.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
              >
                <Download className="h-4 w-4" />
                <span>
                  {item.downloadType === "github_release" ? "前往 Release 下載" : "下載 ZIP / 原始碼"}
                </span>
              </a>

              <a
                href={item.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
              >
                <Github className="h-3.5 w-3.5" />
                <span>在 GitHub 查看</span>
                <ExternalLink className="h-3 w-3 text-zinc-400" />
              </a>

              <BookmarkButton slug={item.slug} />
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 space-y-3">
            <div className="text-xs font-medium text-zinc-500">創作者與標籤</div>
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/u?user=${encodeURIComponent(item.authorGithub)}`}
                className="flex items-center gap-2.5 group"
              >
                <img
                  src={item.authorAvatarUrl}
                  alt={item.authorGithub}
                  className="h-8 w-8 rounded-full border border-zinc-200 dark:border-zinc-700"
                />
                <div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 group-hover:underline">
                    {item.authorName}
                  </div>
                  <div className="font-mono text-xs text-zinc-500">@{item.authorGithub}</div>
                </div>
              </Link>

              {item.sponsorUrl && (
                <a
                  href={item.sponsorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                >
                  <Heart className="h-3.5 w-3.5" />
                  贊助
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-zinc-100 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-400"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <a
            href={reportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 px-4 py-2 text-xs text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-900 transition"
          >
            <Flag className="h-3.5 w-3.5" />
            檢舉問題資源（GitHub Issue）
          </a>
        </aside>
      </div>
    </div>
  );
}
