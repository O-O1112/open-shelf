# OpenShelf

**GitHub-backed open marketplace for code, AI prompts, design assets, and apps.**

OpenShelf 採用近似 **AstroBox-Repo** 的零成本分散式託管架構：所有資源檔案、版本發布與原始碼皆留在創作者自己的 GitHub Repository；中央索引（`registry/index.json`）僅記錄通過格式驗證的 Repo 清單，並透過 **GitHub Actions** 定時同步資料、靜態建置並發布至 **GitHub Pages**。

## 專案特色

- **四類全資源支援**：程式碼（`code`）、AI 指令／Skills（`prompt`）、設計資源（`asset`）、應用程式（`app`）。
- **零伺服器維運費**：全靜態匯出（Next.js `output: 'export'`），直接部署於 GitHub Pages。
- **即貼即檢自助投稿（`/submit`）**：輸入任何公開 GitHub Repo 網址，瀏覽器即時驗證 `openshelf.json` 並產生登記設定。
- **自動化 PR 審查**：`pr-validate.yml` 自動檢查索引格式與安全限制；檢舉走 GitHub Issue 模板。
- **無痛支持作者**：支援 `author.sponsorUrl` 自由填寫贊助連結。

## 目錄結構

- `src/`：Next.js App Router 前端頁面、靜態搜尋元件、Manifest 驗證器、Markdown 清洗器與 Registry 同步核心。
- `registry/`：中央資源索引（`index.json`）、JSON Schema 與內建 4 類範例資源（`registry/examples/`）。
- `scripts/`：CI 與本機使用的同步腳本（`sync-registry.ts`）與 PR 檢查腳本（`validate-registry.ts`）。
- `tests/`：Node 原生單元測試（`manifestValidator.test.ts`、`registrySync.test.ts`）。
- `docs/`：實作計畫（`implementation_plan/`）與規格文件（`spec/`）。

## 本機開發與測試

```bash
cp .env.example .env
npm install
npm test
npm run dev
```

建置 GitHub Pages 靜態輸出：

```bash
npm run build
```

Docker 本機／內網預覽：

```bash
docker compose up --build -d
```

## 上架你的資源到 OpenShelf

詳見 [openshelf_manifest_spec.md](./docs/spec/openshelf_manifest_spec.md)。簡而言之，在你的 GitHub Repo 根目錄放好 `openshelf.json` 與 `README.md`，前往 `/submit` 驗證通過後提交 PR 修改 `registry/index.json` 即可。
