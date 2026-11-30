function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderInline(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(
    /`([^`]+)`/g,
    '<code class="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono text-[0.85em]">$1</code>'
  );
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-zinc-900 dark:text-zinc-100">$1</strong>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, label: string, url: string) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-blue-600 dark:text-blue-400 underline underline-offset-4 hover:opacity-80">${label}</a>`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string) => {
    return `<span class="text-zinc-500">${label}</span>`;
  });
  return out;
}

/**
 * 將 Markdown 轉為已清洗的安全 HTML，預先跳脫所有原始 HTML 標籤與危險協定以防止 XSS。
 */
export function renderSafeMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        `<ul class="list-disc pl-5 space-y-1.5 text-zinc-700 dark:text-zinc-300 my-3">${listItems.join("")}</ul>`
      );
      listItems = [];
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      flushList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          `<pre class="my-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200"><code>${escapeHtml(
            codeLines.join("\n")
          )}</code></pre>`
        );
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    if (trimmed.startsWith("### ")) {
      flushList();
      blocks.push(`<h3 class="mt-6 mb-2 text-base font-semibold text-zinc-900 dark:text-zinc-100">${renderInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith("## ")) {
      flushList();
      blocks.push(
        `<h2 class="mt-7 mb-2.5 text-lg font-semibold text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800 pb-2">${renderInline(
          trimmed.slice(3)
        )}</h2>`
      );
    } else if (trimmed.startsWith("# ")) {
      flushList();
      blocks.push(`<h1 class="mt-2 mb-3 text-xl font-bold text-zinc-950 dark:text-white">${renderInline(trimmed.slice(2))}</h1>`);
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      listItems.push(`<li>${renderInline(trimmed.slice(2))}</li>`);
    } else {
      flushList();
      blocks.push(`<p class="my-3 leading-7 text-zinc-700 dark:text-zinc-300">${renderInline(trimmed)}</p>`);
    }
  }

  flushList();
  if (inCode && codeLines.length > 0) {
    blocks.push(
      `<pre class="my-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200"><code>${escapeHtml(
        codeLines.join("\n")
      )}</code></pre>`
    );
  }

  return blocks.join("\n");
}
