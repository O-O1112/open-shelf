"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyCodeBox({
  code,
  label = "快捷指令 / 程式碼片段",
}: {
  code: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-xl border border-hairline bg-[#080C15] overflow-hidden">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5 bg-surface/60">
        <span className="text-xs font-mono text-slate-400">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-elevated px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-300 transition"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? "已複製" : "一鍵複製"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}
