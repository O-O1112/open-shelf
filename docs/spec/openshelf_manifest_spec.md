# `openshelf.json` 資源協定規格書（v1）

想將資源上架至 **OpenShelf** 的創作者，只需在自己的公開 GitHub Repository 根目錄建立 `openshelf.json` 與 `README.md`。

## 欄位說明

| 欄位 | 型別 | 必填 | 說明 |
| :--- | :--- | :---: | :--- |
| `schemaVersion` | `number` | 是 | 固定為 `1` |
| `id` | `string` | 是 | 反向網域格式唯一 ID（如 `io.github.alice.code-audit`），僅限小寫英數字、`.`、`-`、`_` |
| `name` | `string` | 是 | 資源顯示名稱（2–60 字元） |
| `summary` | `string` | 是 | 一句話介紹（8–160 字元） |
| `category` | `string` | 是 | 僅限 `code`、`prompt`、`asset`、`app` 四選一 |
| `tags` | `string[]` | 是 | 1–6 個小寫標籤（如 `["typescript", "react"]`） |
| `version` | `string` | 是 | 語義化版本號（如 `1.0.0`） |
| `license` | `string` | 是 | 開源或使用授權（如 `MIT`、`Apache-2.0`、`CC-BY-4.0`） |
| `author` | `object` | 是 | `{ name, github, sponsorUrl? }`；`sponsorUrl` 僅允許 `https://` |
| `entry` | `object` | 是 | 入口路徑設定：`readme`（預設 `README.md`）、`cover?`、`copyPayload?`（文字/程式碼/Prompt 檔案相對路徑，供前台一鍵複製）、`downloadType`（`github_release` \| `repo_zip` \| `external_url`）、`externalUrl?`（僅允許 `https://`） |

## 安全限制

1. 所有 URL（`sponsorUrl`、`externalUrl`）強制僅允許 `https://`，禁止 `javascript:`、`data:` 等危險協定。
2. 所有 Repo 相對路徑（`readme`、`cover`、`copyPayload`）禁止 `..` 路徑穿越或絕對路徑。
3. 審核通過的資源索引登記於 `registry/index.json`；被檢舉確認違規者可由維護者將索引條目設為 `suspended` 或移除。
