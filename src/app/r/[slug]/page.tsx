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
  withBasePath,
} from "@/lib/catalog";
import { renderSafeMarkdown } from "@/lib/markdown";
import { CopyCodeBox } from "@/components/CopyCodeBox";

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
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回資源市集
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {item.coverUrl && (
            <div className="rounded-2xl border border-hairline bg-[#080C15] overflow-hidden aspect-[16/9]">
              <img
                src={withBasePath(item.coverUrl)}
                alt={item.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          {item.copyPayload && (
            <CopyCodeBox
              code={item.copyPayload}
              label={item.category === "prompt" ? "AI Prompt 指令內容" : "快速取用程式碼 / 指令"}
            />
          )}

          <section className="rounded-2xl border border-hairline bg-surface p-6">
            <div
              className="prose-invert max-w-none text-sm"
              dangerouslySetInnerHTML={{ __html: readmeHtml }}
            />
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-hairline bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
              >
                {meta.label} · {meta.zhLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-300">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400/30" />
                {item.stars}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-white">{item.name}</h1>
              <p className="text-sm text-slate-400 leading-relaxed">{item.summary}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                <div className="text-slate-500">版本</div>
                <div className="font-mono text-slate-200 mt-0.5">v{item.version}</div>
              </div>
              <div className="rounded-lg border border-hairline bg-canvas p-2.5">
                <div className="text-slate-500 flex items-center gap-1">
                  <Scale className="h-3 w-3" /> 授權
                </div>
                <div className="font-mono text-slate-200 mt-0.5">{item.license}</div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={item.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition"
              >
                <Download className="h-4 w-4" />
                <span>
                  {item.downloadType === "github_release" ? "前往 Release 下載" : "取得完整資源"}
                </span>
              </a>

              <a
                href={item.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:text-white transition"
              >
                <Github className="h-4 w-4" />
                <span>查看 GitHub Repo</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-hairline bg-surface p-5 space-y-3">
            <div className="text-xs font-medium text-slate-400">創作者與標籤</div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">{item.authorName}</div>
                <a
                  href={`https://github.com/${item.authorGithub}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-sky-400 hover:underline"
                >
                  @{item.authorGithub}
                </a>
              </div>
              {item.sponsorUrl && (
                <a
                  href={item.sponsorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-400/20 transition"
                >
                  <Heart className="h-3.5 w-3.5" />
                  贊助作者
                </a>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-canvas px-2 py-0.5 font-mono text-[11px] text-slate-400 border border-hairline"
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
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-transparent px-4 py-2 text-xs text-slate-500 hover:border-red-500/40 hover:text-red-400 transition"
          >
            <Flag className="h-3.5 w-3.5" />
            檢舉違規或失效資源（GitHub Issue）
          </a>
        </aside>
      </div>
    </div>
  );
}
