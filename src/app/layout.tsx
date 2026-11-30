import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { AuthProvider } from "@/lib/authClient";
import { withBasePath } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "OpenShelf — GitHub 驅動的開源資源目錄",
  description:
    "收集開源程式碼、AI 指令、設計素材與開發工具的公開索引市集。資源皆保留於原作者 GitHub 倉庫。",
  icons: {
    icon: withBasePath("/favicon.svg"),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#09090B] py-6 text-xs text-zinc-500">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p>OpenShelf · GitHub Registry 索引系統 · 資源版權歸各原作者所有</p>
              <a
                href="https://github.com/O-O1112/open-shelf"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono hover:text-zinc-900 dark:hover:text-zinc-200 transition"
              >
                O-O1112/open-shelf
              </a>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
