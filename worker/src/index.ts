import {
  decryptSecretText,
  encryptSecretText,
  signToken,
  verifyToken,
  type SessionPayload,
} from "./crypto.ts";
import { createSubmissionPr } from "./githubPr.ts";
import { isSafeHttpsUrl, parseGitHubRepoInput } from "../../src/lib/manifestValidator.ts";

export interface Env {
  DB: D1Database;
  FRONTEND_ORIGIN: string;
  FRONTEND_BASE_PATH?: string;
  REGISTRY_REPO: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  TOKEN_ENCRYPTION_KEY: string;
}

interface UserRow {
  github_id: number;
  login: string;
  name: string;
  avatar_url: string;
  bio: string;
  sponsor_url: string;
  github_access_token_enc: string;
  created_at: string;
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get("Origin") || "";
  const allowed = new Set([env.FRONTEND_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"]);
  const allowOrigin = allowed.has(origin) ? origin : env.FRONTEND_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
}

function json(data: unknown, status: number, request: Request, env: Env): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(request, env) },
  });
}

async function authenticate(request: Request, env: Env): Promise<UserRow | null> {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const payload = await verifyToken<SessionPayload>(auth.slice(7).trim(), env.SESSION_SECRET);
  if (!payload) return null;
  const user = await env.DB.prepare("SELECT * FROM users WHERE github_id = ?")
    .bind(payload.sub)
    .first<UserRow>();
  return user ?? null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const basePath = env.FRONTEND_BASE_PATH || "";

    if (path === "/api/health") {
      return json({ ok: true, service: "openshelf-api" }, 200, request, env);
    }

    // 1. OAuth Login Redirect
    if (path === "/api/auth/login" && request.method === "GET") {
      if (!env.GITHUB_CLIENT_ID || !env.SESSION_SECRET) {
        return json({ error: "GitHub OAuth 尚未配置" }, 500, request, env);
      }
      const state = await signToken(
        { nonce: crypto.randomUUID(), exp: Date.now() + 10 * 60 * 1000 },
        env.SESSION_SECRET
      );
      const callbackUrl = `${url.origin}/api/auth/callback`;
      const ghUrl = new URL("https://github.com/login/oauth/authorize");
      ghUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      ghUrl.searchParams.set("redirect_uri", callbackUrl);
      ghUrl.searchParams.set("scope", "read:user public_repo");
      ghUrl.searchParams.set("state", state);
      return Response.redirect(ghUrl.toString(), 302);
    }

    // 2. OAuth Callback -> upsert D1 user -> redirect with fragment JWT
    if (path === "/api/auth/callback" && request.method === "GET") {
      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      const stateOk = await verifyToken<{ nonce: string; exp: number }>(state, env.SESSION_SECRET);
      if (!code || !stateOk) {
        return Response.redirect(`${env.FRONTEND_ORIGIN}${basePath}/auth/callback/#error=invalid_state`, 302);
      }

      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        return Response.redirect(`${env.FRONTEND_ORIGIN}${basePath}/auth/callback/#error=oauth_failed`, 302);
      }

      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${tokenData.access_token}`,
          "User-Agent": "OpenShelf-Worker",
        },
      });
      if (!userRes.ok) {
        return Response.redirect(`${env.FRONTEND_ORIGIN}${basePath}/auth/callback/#error=user_fetch_failed`, 302);
      }

      const ghUser = (await userRes.json()) as {
        id: number;
        login: string;
        name: string | null;
        avatar_url: string;
        bio: string | null;
      };

      const encToken = await encryptSecretText(tokenData.access_token, env.TOKEN_ENCRYPTION_KEY);
      await env.DB.prepare(
        `INSERT INTO users (github_id, login, name, avatar_url, bio, github_access_token_enc)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(github_id) DO UPDATE SET
           login = excluded.login,
           avatar_url = excluded.avatar_url,
           github_access_token_enc = excluded.github_access_token_enc,
           updated_at = datetime('now')`
      )
        .bind(
          ghUser.id,
          ghUser.login,
          ghUser.name || ghUser.login,
          ghUser.avatar_url,
          ghUser.bio || "",
          encToken
        )
        .run();

      const sessionJwt = await signToken(
        { sub: ghUser.id, login: ghUser.login, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 },
        env.SESSION_SECRET
      );
      return Response.redirect(
        `${env.FRONTEND_ORIGIN}${basePath}/auth/callback/#session=${encodeURIComponent(sessionJwt)}`,
        302
      );
    }

    // 3. Public Creator Profile
    if (path.startsWith("/api/users/") && request.method === "GET") {
      const login = decodeURIComponent(path.slice("/api/users/".length)).trim();
      const row = await env.DB.prepare(
        "SELECT github_id, login, name, avatar_url, bio, sponsor_url, created_at FROM users WHERE lower(login) = lower(?)"
      )
        .bind(login)
        .first<Omit<UserRow, "github_access_token_enc">>();
      if (!row) {
        return json({ error: "找不到該帳號資料" }, 404, request, env);
      }
      return json({ user: row }, 200, request, env);
    }

    // Authenticated endpoints below
    const user = await authenticate(request, env);
    if (!user) {
      return json({ error: "請先登入 GitHub 帳號" }, 401, request, env);
    }

    if (path === "/api/me" && request.method === "GET") {
      return json(
        {
          user: {
            githubId: user.github_id,
            login: user.login,
            name: user.name,
            avatarUrl: user.avatar_url,
            bio: user.bio,
            sponsorUrl: user.sponsor_url,
            createdAt: user.created_at,
          },
        },
        200,
        request,
        env
      );
    }

    if (path === "/api/me" && request.method === "PATCH") {
      const body = (await request.json()) as { name?: string; bio?: string; sponsorUrl?: string };
      const nextName = (body.name ?? user.name).trim().slice(0, 40) || user.login;
      const nextBio = (body.bio ?? user.bio).trim().slice(0, 240);
      const nextSponsor = (body.sponsorUrl ?? user.sponsor_url).trim();
      if (nextSponsor && !isSafeHttpsUrl(nextSponsor)) {
        return json({ error: "贊助連結必須為 https:// 網址" }, 400, request, env);
      }

      await env.DB.prepare(
        "UPDATE users SET name = ?, bio = ?, sponsor_url = ?, updated_at = datetime('now') WHERE github_id = ?"
      )
        .bind(nextName, nextBio, nextSponsor, user.github_id)
        .run();

      return json(
        { ok: true, user: { login: user.login, name: nextName, bio: nextBio, sponsorUrl: nextSponsor } },
        200,
        request,
        env
      );
    }

    if (path === "/api/bookmarks" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT resource_slug FROM bookmarks WHERE user_github_id = ? ORDER BY created_at DESC"
      )
        .bind(user.github_id)
        .all<{ resource_slug: string }>();
      return json({ slugs: results.map((r) => r.resource_slug) }, 200, request, env);
    }

    if (path === "/api/bookmarks" && request.method === "POST") {
      const body = (await request.json()) as { slug?: string };
      const slug = (body.slug || "").trim();
      if (!/^[a-z0-9-]{2,64}$/.test(slug)) {
        return json({ error: "無效的資源 Slug" }, 400, request, env);
      }
      await env.DB.prepare(
        "INSERT OR IGNORE INTO bookmarks (user_github_id, resource_slug) VALUES (?, ?)"
      )
        .bind(user.github_id, slug)
        .run();
      return json({ ok: true, slug }, 200, request, env);
    }

    if (path.startsWith("/api/bookmarks/") && request.method === "DELETE") {
      const slug = decodeURIComponent(path.slice("/api/bookmarks/".length)).trim();
      await env.DB.prepare("DELETE FROM bookmarks WHERE user_github_id = ? AND resource_slug = ?")
        .bind(user.github_id, slug)
        .run();
      return json({ ok: true, slug }, 200, request, env);
    }

    if (path === "/api/submissions" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT id, slug, repo, branch, pr_url, status, created_at FROM submissions WHERE user_github_id = ? ORDER BY created_at DESC"
      )
        .bind(user.github_id)
        .all();
      return json({ submissions: results }, 200, request, env);
    }

    if (path === "/api/submit-pr" && request.method === "POST") {
      const body = (await request.json()) as { repo?: string; branch?: string };
      const parsed = parseGitHubRepoInput(body.repo || "");
      if (!parsed) {
        return json({ error: "請輸入合法的公開 GitHub Repo" }, 400, request, env);
      }
      const targetRepo = `${parsed.owner}/${parsed.repo}`;
      const targetBranch = (body.branch || "main").trim() || "main";

      try {
        const ghToken = await decryptSecretText(
          user.github_access_token_enc,
          env.TOKEN_ENCRYPTION_KEY
        );
        const created = await createSubmissionPr({
          token: ghToken,
          userLogin: user.login,
          registryRepo: env.REGISTRY_REPO,
          targetRepo,
          targetBranch,
        });
        await env.DB.prepare(
          "INSERT INTO submissions (user_github_id, slug, repo, branch, pr_url) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(user.github_id, created.slug, targetRepo, targetBranch, created.prUrl)
          .run();
        return json({ ok: true, ...created }, 201, request, env);
      } catch (err) {
        return json(
          { error: err instanceof Error ? err.message : "自動建立 PR 失敗" },
          400,
          request,
          env
        );
      }
    }

    return json({ error: "Not found" }, 404, request, env);
  },
};
