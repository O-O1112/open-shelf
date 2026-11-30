# OpenShelf

**GitHub 驅動的開源萬用資源目錄（GitHub Pages × Cloudflare Workers & D1）**

OpenShelf 採用類似 **AstroBox-Repo** 的分散式設計：所有程式碼、AI 指令、設計素材與應用工具都留在原作者自己的 GitHub Repository。中央索引（`registry/index.json`）僅登錄已審核倉庫，由 GitHub Actions 定期同步 Star 數、README 與 Release 並靜態發布；帳號系統則由 `worker/` 內的 Cloudflare Workers + D1 提供 GitHub OAuth 登入、跨裝置收藏與自動發 PR 功能。

## 目錄結構

- `src/`：Next.js 靜態目錄前台（`/`、`/r/[slug]`、`/submit`、`/account`、`/u`、`/auth/callback`、`/docs`）。
- `worker/`：Cloudflare Workers + D1 SQLite 後端 API（GitHub OAuth、HMAC JWT Session、AES-GCM Token 加密、書籤與自動 PR）。
- `registry/`：公開倉庫索引（`index.json`）與 Schema（`openshelf.v1.schema.json`）。
- `scripts/`：同步腳本（`sync-registry.ts`）與 PR 檢查腳本（`validate-registry.ts`）。
- `tests/`：單元測試（Manifest 驗證、Registry 同步、Worker JWT/AES-GCM 加密）。
- `docs/`：架構計畫與規格文件。

## 本機開發與驗證

```bash
cp .env.example .env
npm install
npm test
npm run build
```

## 部署帳號後端（Cloudflare Workers + D1）

```bash
cd worker
npm install
npx wrangler d1 create openshelf-db
# 將產生的 database_id 填入 worker/wrangler.toml
npx wrangler d1 migrations apply openshelf-db --remote
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TOKEN_ENCRYPTION_KEY
npx wrangler deploy
```

部署完成後，將 Worker 網址加入 GitHub Repo 的 **Settings → Secrets and variables → Actions → Variables**（變數名 `NEXT_PUBLIC_API_URL`），重新觸發 Deploy 即可啟用站內 GitHub 登入與一鍵投稿 PR。
