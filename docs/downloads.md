# 下载与依赖登记（downloads.md）

> 依据 `SYSTEM_GLOBAL.md` §7 建立。本次盘点未执行任何下载或安装；以下仅登记 `g:\邹熙\darw` 仓库中现有依赖与本地数据文件。

## 后端 Node.js 依赖（`backend/auth-demo/package.json`）

| 内容 | 版本 | 来源 | 安装位置 | 大小 | 用途 |
|---|---|---|---|---|---|
| `bcryptjs` | `^2.4.3` | npm（据 `package-lock.json`） | `backend/auth-demo/node_modules/` | 未统计 | 密码哈希 |
| `cors` | `^2.8.5` | npm | `backend/auth-demo/node_modules/` | 未统计 | 跨域中间件 |
| `dotenv` | `^16.4.5` | npm | `backend/auth-demo/node_modules/` | 未统计 | 环境变量加载 |
| `express` | `^4.19.2` | npm | `backend/auth-demo/node_modules/` | 未统计 | HTTP 服务框架 |
| `mysql2` | `^3.11.0` | npm | `backend/auth-demo/node_modules/` | 未统计 | 可选 MySQL 客户端 |
| `sql.js` | `^1.14.1` | npm | `backend/auth-demo/node_modules/` | 未统计 | SQLite（WASM）本地数据库 |
| `uuid` | `^14.0.1` | npm | `backend/auth-demo/node_modules/` | 未统计 | 房间/实体 ID 生成 |

## 本地数据文件

| 内容 | 版本/日期 | 来源 | 安装位置 | 大小 | 用途 |
|---|---|---|---|---|---|
| `anime_characters.json` | 2026-08-05 | 仓库内 `sync-anilist.js`（据文件名推断，待确认） | `backend/auth-demo/data/anime_characters.json` | 172,329 bytes | 动漫角色数据 |

## Android 端（待核实）

- Gradle 版本目录位于 `android/gradle/libs.versions.toml`；本次未逐项读取与统计体积。

## Cloudflare Workers 依赖（`cloudflare/package.json`，2026-12-21 经 Barry 同意安装）

| 内容 | 版本 | 来源 | 安装位置 | 大小 | 用途 |
|---|---|---|---|---|---|
| `hono` | `^4.12.0` | npm | `cloudflare/node_modules/` | 共 83 包（含传递依赖） | Workers 轻量化 Web 框架 |
| `wrangler` | `^4.83.0`（实际解析 `4.176.0`） | npm | `cloudflare/node_modules/` | 同上 | Cloudflare Workers CLI 与本地仿真 |
