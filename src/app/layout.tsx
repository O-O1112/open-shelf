import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { withBasePath } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "OpenShelf — GitHub 驅動的開源萬用資源市集",
  description:
    "收集程式碼、AI 指令 (Prompt)、設計素材與工具 App 的開源市集。資源皆託管於創作者 GitHub，免費索引、即檢即用。",
  icons: {
    icon: withBasePath("/favicon.svg"),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-screen bg-canvas text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-hairline bg-[#080C15] py-8 text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>
              OpenShelf · 採 GitHub Registry 索引機制與 GitHub Pages 靜態託管，資源版權歸各原作者所有。
            </p>
            <div className="flex items-center gap-4 font-mono">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300 transition"
              >
                Powered by GitHub Pages
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
