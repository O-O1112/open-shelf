"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Github, LogOut, Moon, Sun, User } from "lucide-react";
import { useAuth } from "@/lib/authClient";

export function OpenShelfMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="5" width="24" height="22" rx="3" stroke="currentColor" strokeWidth="2.2" />
      <path d="M4 13H28M4 20H28M14 13V27" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

export function Navbar() {
  const { apiConfigured, user, loginWithGitHub, logout } = useAuth();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("openshelf_theme");
    const isDark = saved === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("openshelf_theme", next ? "dark" : "light");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
            <OpenShelfMark className="h-5 w-5" />
            <span className="text-base font-semibold tracking-tight">OpenShelf</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-5 text-sm text-zinc-600 dark:text-zinc-400">
            <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition">
              資源目錄
            </Link>
            <Link href="/submit" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition">
              提交上架
            </Link>
            <Link href="/docs" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition">
              規範文件
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="切換深淺主題"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600 transition"
              >
                <img
                  src={user.avatarUrl}
                  alt={user.login}
                  className="h-4 w-4 rounded-full"
                />
                <span className="font-mono">@{user.login}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                title="登出"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : apiConfigured ? (
            <button
              type="button"
              onClick={loginWithGitHub}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 dark:bg-zinc-100 px-3 py-1.5 text-xs font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
            >
              <Github className="h-3.5 w-3.5" />
              <span>GitHub 登入</span>
            </button>
          ) : (
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <User className="h-3.5 w-3.5" />
              <span>帳號中心</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
