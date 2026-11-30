"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { getApiBaseUrl } from "./catalog";

export interface AuthUser {
  githubId: number;
  login: string;
  name: string;
  avatarUrl: string;
  bio: string;
  sponsorUrl: string;
  createdAt?: string;
}

export interface SubmissionRecord {
  id: number;
  slug: string;
  repo: string;
  branch: string;
  pr_url: string;
  status: string;
  created_at: string;
}

interface AuthContextValue {
  apiConfigured: boolean;
  apiBaseUrl: string;
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  bookmarks: Set<string>;
  loginWithGitHub: () => void;
  setSessionToken: (jwt: string) => Promise<void>;
  logout: () => void;
  toggleBookmark: (slug: string) => Promise<void>;
  updateProfile: (patch: { name?: string; bio?: string; sponsorUrl?: string }) => Promise<void>;
  submitAutoPr: (repo: string, branch: string) => Promise<{ prUrl: string; slug: string }>;
  fetchSubmissions: () => Promise<SubmissionRecord[]>;
}

const SESSION_KEY = "openshelf_session_jwt";
const LOCAL_BOOKMARKS_KEY = "openshelf_local_bookmarks";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const apiBaseUrl = getApiBaseUrl();
  const apiConfigured = Boolean(apiBaseUrl);

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const loadLocalBookmarks = useCallback(() => {
    try {
      const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
      if (raw) setBookmarks(new Set(JSON.parse(raw) as string[]));
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchAccountState = useCallback(
    async (jwt: string) => {
      if (!apiBaseUrl) return;
      const headers = { Authorization: `Bearer ${jwt}` };
      const [meRes, bmRes] = await Promise.all([
        fetch(`${apiBaseUrl}/api/me`, { headers }),
        fetch(`${apiBaseUrl}/api/bookmarks`, { headers }),
      ]);
      if (!meRes.ok) {
        localStorage.removeItem(SESSION_KEY);
        setToken(null);
        setUser(null);
        loadLocalBookmarks();
        return;
      }
      const meJson = (await meRes.json()) as { user: AuthUser };
      setUser(meJson.user);
      if (bmRes.ok) {
        const bmJson = (await bmRes.json()) as { slugs: string[] };
        setBookmarks(new Set(bmJson.slugs));
      }
    },
    [apiBaseUrl, loadLocalBookmarks]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const storedJwt = localStorage.getItem(SESSION_KEY);
        if (storedJwt && apiBaseUrl) {
          setToken(storedJwt);
          await fetchAccountState(storedJwt);
        } else {
          loadLocalBookmarks();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [apiBaseUrl, fetchAccountState, loadLocalBookmarks]);

  const setSessionToken = useCallback(
    async (jwt: string) => {
      localStorage.setItem(SESSION_KEY, jwt);
      setToken(jwt);
      await fetchAccountState(jwt);
    },
    [fetchAccountState]
  );

  const loginWithGitHub = useCallback(() => {
    if (!apiBaseUrl) return;
    window.location.href = `${apiBaseUrl}/api/auth/login`;
  }, [apiBaseUrl]);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setToken(null);
    setUser(null);
    loadLocalBookmarks();
  }, [loadLocalBookmarks]);

  const toggleBookmark = useCallback(
    async (slug: string) => {
      const exists = bookmarks.has(slug);
      const next = new Set(bookmarks);
      if (exists) next.delete(slug);
      else next.add(slug);
      setBookmarks(next);

      if (token && apiBaseUrl) {
        await fetch(
          exists ? `${apiBaseUrl}/api/bookmarks/${encodeURIComponent(slug)}` : `${apiBaseUrl}/api/bookmarks`,
          {
            method: exists ? "DELETE" : "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: exists ? undefined : JSON.stringify({ slug }),
          }
        );
      } else {
        localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify([...next]));
      }
    },
    [apiBaseUrl, bookmarks, token]
  );

  const updateProfile = useCallback(
    async (patch: { name?: string; bio?: string; sponsorUrl?: string }) => {
      if (!token || !apiBaseUrl) throw new Error("尚未登入帳號");
      const res = await fetch(`${apiBaseUrl}/api/me`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { error?: string; user?: Partial<AuthUser> };
      if (!res.ok) throw new Error(data.error || "更新失敗");
      setUser((prev) => (prev ? { ...prev, ...data.user } : prev));
    },
    [apiBaseUrl, token]
  );

  const submitAutoPr = useCallback(
    async (repo: string, branch: string) => {
      if (!token || !apiBaseUrl) throw new Error("請先登入 GitHub 帳號");
      const res = await fetch(`${apiBaseUrl}/api/submit-pr`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ repo, branch }),
      });
      const data = (await res.json()) as { error?: string; prUrl?: string; slug?: string };
      if (!res.ok || !data.prUrl || !data.slug) {
        throw new Error(data.error || "自動送出 PR 失敗");
      }
      return { prUrl: data.prUrl, slug: data.slug };
    },
    [apiBaseUrl, token]
  );

  const fetchSubmissions = useCallback(async () => {
    if (!token || !apiBaseUrl) return [];
    const res = await fetch(`${apiBaseUrl}/api/submissions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { submissions?: SubmissionRecord[] };
    return data.submissions || [];
  }, [apiBaseUrl, token]);

  const value = useMemo(
    () => ({
      apiConfigured,
      apiBaseUrl,
      user,
      token,
      loading,
      bookmarks,
      loginWithGitHub,
      setSessionToken,
      logout,
      toggleBookmark,
      updateProfile,
      submitAutoPr,
      fetchSubmissions,
    }),
    [
      apiConfigured,
      apiBaseUrl,
      user,
      token,
      loading,
      bookmarks,
      loginWithGitHub,
      setSessionToken,
      logout,
      toggleBookmark,
      updateProfile,
      submitAutoPr,
      fetchSubmissions,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
