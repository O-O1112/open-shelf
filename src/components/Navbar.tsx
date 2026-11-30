import Link from "next/link";
import { BookOpen, PlusCircle } from "lucide-react";

export function OpenShelfLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="navLogoGrad" x1="10" y1="54" x2="52" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <path
        d="M40 14H14V52H42V32"
        stroke="url(#navLogoGrad)"
        strokeWidth="5.5"
        strokeLinecap="square"
      />
      <rect x="14" y="40" width="20" height="5" fill="url(#navLogoGrad)" />
      <rect x="20" y="31" width="18" height="5" fill="url(#navLogoGrad)" />
      <rect x="28" y="22" width="18" height="5" fill="url(#navLogoGrad)" />
      <path d="M51 6L53.2 11.8L59 14L53.2 16.2L51 22L48.8 16.2L43 14L48.8 11.8L51 6Z" fill="#A3E635" />
    </svg>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <OpenShelfLogo className="h-7 w-7 transition-transform group-hover:scale-105" />
            <span className="text-lg font-bold tracking-tight text-white">OpenShelf</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-5 text-sm text-slate-400">
            <Link href="/" className="hover:text-white transition">
              探索市集
            </Link>
            <Link href="/docs" className="inline-flex items-center gap-1.5 hover:text-white transition">
              <BookOpen className="h-4 w-4" />
              上架規範
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/docs"
            className="sm:hidden text-xs text-slate-400 hover:text-white px-2 py-1.5"
          >
            規範
          </Link>
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 transition shadow-sm shadow-sky-500/20"
          >
            <PlusCircle className="h-4 w-4" />
            <span>提交 GitHub Repo</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
