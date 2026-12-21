# 未测试清单（untested.md）

> 依据 `SYSTEM_GLOBAL.md` §12.2 建立。以下仅保留当前**尚未完全实测通过**的条目；本次（2026-12-21）按 Barry 指示对除接口（`U-07`）外的所有条目执行了统一测试/核查。

| 编号 | 模块 / 脚本 | 状态 | 原因 / 实际结果 |
|---|---|---|---|
| U-04 | `backend/auth-demo/qa/run_a.mjs` ~ `run_e.mjs`（`run_f` 1/1 PASS） | 需对齐旧夹具 | 2026-12-21 实测：`run_f` 1/1 PASS；`run_a` 22/25、`run_b` 17/27、`run_c/d/e` 退出码 1，失败项**全部为旧规则夹具冲突**（如 `blank_count=0`、「无狼+有天使」、白板不知身份、白板/天使常规黑夜杀人） |
| U-05 | `backend/auth-demo/werewolf-test.mjs` / `werewolf-diag.mjs` | 部分未测试（Not Tested） | 2026-12-21 语法检查均通过（exit 0）；未启动独立端到端运行 |
| U-06 | 抽签 Web 端（`server.js` + `web/app.js` / `app.css` / `index.html`） | 部分未测试（Not Tested） | 2026-12-21 语法检查 `server.js` / `web/app.js` 均通过（exit 0）；未执行浏览器 UI 端到端操作测试 |
| U-07 | `POST /api/anime/sync`（Bangumi API v0 外网同步） | 未测试（Not Tested） | 已切为异步 `spawn` + `sync-bangumi.js`；2026-12-21 本机 5s 探测 `api.bgm.tv` 与 `api.bangumi.lol` 均超时（`AbortError`），未执行实际外网同步（本地 500 条数据完好） |
| U-08 | Docker 构建与运行（`docker-compose.yml` + `backend/Dockerfile`） | 未测试（Not Tested） | `docker compose config` 校验通过（exit 0，仅 `version` 字段过时警告）；但本机 Docker Desktop daemon 未启动（`docker info` exit 1），未构建镜像或启动容器 |
| U-09 | Android 端编译与真机联机测试 | 未测试（Not Tested） | 本机有 `java`（JDK 25），但缺少 `android/app/google-services.json` 且未检测到 `adb`，按 §12.2 未下载/安装任何组件 |
| U-11 | Cloudflare Workers 线上部署与远端 D1 种子导入 | 待部署 / 未测试（Not Tested） | 远端 D1 `draw-guess-db`（`6e1ebc2e-a8e1-4856-936d-a3b45345c7c6`）已建库并完成 `0001_init.sql` 建表；本地 `wrangler deploy --dry-run`、纯单测与 `wrangler dev --local` 冒烟测试全部通过；因本机 `wrangler` 尚未登录（`npx wrangler login`），远端 500 条种子导入与线上 `wrangler deploy` 尚未执行 |
