# 修改记录（changelog.md）

> 依据 `SYSTEM_GLOBAL.md` §14.1 建立。以下历史记录整理自 `g:\邹熙\darw` 的 Git 提交历史与 2026-12-21 工作区现状。

## 2026-12-24（上线《命悬一线 · 二次元线》、首页入口与仓库结构整理）

- **日期时间：** 2026-12-24
- **关联任务编号：** 命悬一线（Ito）上线与 GitHub 同步
- **修改的文件列表：**
  - 新增：`cloudflare/migrations/0002_ito.sql` ~ `0007_ito_avatar_color.sql`、`cloudflare/src/lib/ito-rules.js`、`cloudflare/src/routes/ito.js`、`cloudflare/scripts/fill-anime-cn.mjs`、`cloudflare/scripts/test-ito-rules.mjs`、`docs/命悬一线-二次元线-游戏规则.md`、`web/ito.html`、`web/ito.css`、`web/ito.js`、`web/ito-avatars.js`、`web/ito-scene3d.js`、`web/vendor/three.module.min.js`
  - 修改：`cloudflare/src/index.js`、`cloudflare/src/routes/anime.js`、`cloudflare/seeds/anime_seed.sql`、`web/index.html`、`README.md`、`docs/changelog.md`
- **修改内容与原因：**
  1. 完整接入纯线上《命悬一线 · 二次元线》游戏（5 套独立题库、可配置倒计时、偏差值排名与翻牌前竞猜加分、动漫中文角色检索与玩家新增入库）。
  2. 新增 16 种动物 Q 版形象（支持换色，移除“梗”角标与香蕉猫，小黄鸭改为普通鸭子）与本地托管 Three.js 3D 中世纪西方奇幻酒馆牌桌 / 领奖台（10 座自适应长桌、四面可隐藏墙体、坐姿酒保、5 分钟不重复避障 NPC、3D 标签自动防重叠）。
  3. 首页 `web/index.html` 增加 `命悬一线` 入口，同步更新 `README.md` 仓库目录结构说明并推送至 GitHub（目标仓库名：`my-web-game`）。
- **验证情况：** `node --check` 与 `node --test cloudflare/scripts/test-ito-rules.mjs`（8/8 PASS）；5 人完整流程本地演示通过（房间 `W4HUSV`）；`wrangler deploy --dry-run` 通过。

## 2026-12-21（首页恢复「狼人杀」入口按钮）

- **日期时间：** 2026-12-21 16:16
- **关联任务编号：** 首页入口调整
- **修改的文件列表：**
  - 修改：`web/index.html`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 要求在首页（`https://824917.xyz/`）左下角恢复 `狼人杀`（`werewolf.html`）暖奶油色胶囊按钮；`draw.html` 仍保持不在首页显示，需输入完整网址访问。
- **验证情况：** `npm run deploy` 成功（Version ID `ebff9f9b-90d1-4cef-949e-e31c05fa08af`）；实测 `https://824917.xyz/` 返回 HTTP 200（`hasWW=True`、`hasDraw=False`）。
- **对应 commit 编号：** 未提交

## 2026-12-21（恢复全部网址直访，保持首页无跳转链接）

- **日期时间：** 2026-12-21 15:49
- **关联任务编号：** 域名访问策略调整
- **修改的文件列表：**
  - 修改：`cloudflare/wrangler.jsonc`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 要求恢复全部网址访问能力（`workers_dev: true`、`preview_urls: true`，以及 `/draw.html`、`/werewolf.html` 直接输入完整网址可访问），同时保持 `https://824917.xyz/` 首页不提供任何可点击跳转链接（[web/index.html](file:///g:/邹熙/darw/web/index.html) 维持无 `.nav-links` 状态）。
- **验证情况：** `npm run deploy` 成功（Version ID `d299108c-5cfc-4e0f-919d-9380234cf0f9`）；实测 `https://824917.xyz/` 返回 HTTP 200（`hasLinks=False`），`https://824917.xyz/draw.html` 返回 HTTP 200，`https://824917.xyz/werewolf.html` 返回 HTTP 200，`https://draw-guess.smallmianbao.workers.dev/` 返回 HTTP 200。
- **对应 commit 编号：** `2b07a37`

## 2026-12-21（锁定仅保留 `https://824917.xyz/` 对外访问并隐藏首页入口链接）

- **日期时间：** 2026-12-21 15:46
- **关联任务编号：** 域名访问收口
- **修改的文件列表：**
  - 修改：`cloudflare/wrangler.jsonc`、`web/index.html`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 要求隐藏除 `https://824917.xyz/` 外的其他对外访问地址，并一并隐藏首页左下角 `抽签工具`（`draw.html`）与 `狼人杀`（`werewolf.html`）导航入口（页面文件本身保留，未删除）；在 `cloudflare/wrangler.jsonc` 中显式写入 `"workers_dev": false` 与 `"preview_urls": false`，防止后续部署意外重新启用 `*.workers.dev` 或 Preview URLs。
- **验证情况：** `npm run deploy` 成功（Version ID `579ea71f-4489-4efe-af1c-191ff8100035`）；实测 `https://824917.xyz/` 返回 HTTP 200（30,009 chars，`hasDraw=False`、`hasWW=False`、`hasNav=False`），`https://draw-guess.smallmianbao.workers.dev/` 返回 HTTP 404。
- **对应 commit 编号：** `2b07a37`

## 2026-12-21（按参考图严格复刻狼人杀 NOCTURNE ARCHIVE 案卷大厅前端）

- **日期时间：** 2026-12-21 15:40
- **关联任务编号：** 狼人杀 UI 精细化重绘
- **修改的文件列表：**
  - 修改：`web/werewolf.html`、`web/werewolf.css`、`web/werewolf.js`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 上传的 `NOCTURNE ARCHIVE · 案卷大厅` 目标效果图全量重构狼人杀视觉细节（不改动任何后端接口与游戏规则）：
  1. 全屏双线羊皮纸边框 + 四角维多利亚卷草花纹 SVG；纸张噪点纹理与暖色暗角。
  2. 顶部题头：新月星芒卷草 + 衬线 `狼人杀` + 啸月灰狼插画 + `NOCTURNE ARCHIVE · 案卷大厅` + 双线分隔 + 右上角探长印章徽章。
  3. 双联复古票券卡片：手绘羽毛笔与羊皮卷插画、古铜钥匙插画、斜贴鼠尾草绿/鎏金棕印章标签、内嵌 6 位房间代码快捷加入栏。
  4. 叠层牛皮纸档案夹（带左上角凸起标签与双层错位底纸）、狼/民/天使/白板矢量徽章、3 列维多利亚圆框侦探头像名册、双侧卷草花纹包裹的暗红火漆印章主按钮（`开始游戏`）。
  5. `werewolf.js` 兼容无 `createElementNS` 存根环境，确保 `run_guards.mjs` 通过。
- **验证情况：** `node --check web/werewolf.js` 通过；`run_guards.mjs` **1/1 PASS**；`npm run deploy` 成功部署至 `https://824917.xyz/werewolf.html`（Version ID `621a0903-8893-4013-83a6-bd6715820d14`）。
- **对应 commit 编号：** `2b07a37`

## 2026-12-21（上线「小小的面包」初始首页并部署至 `824917.xyz`）

- **日期时间：** 2026-12-21 15:33
- **关联任务编号：** 站点首页整合 & `824917.xyz` 上线
- **修改的文件列表：**
  - 移动：`web/index.html` → `web/draw.html`（保留原抽签端）
  - 新增：`web/index.html`（自 `g:\邹熙\index.html` 复制并增加左下角「抽签工具 / 狼人杀」同色系入口胶囊）、`web/assets/*.png`（8 张实际引用的水彩面包/饮品配图）
  - 修改：`web/werewolf.html`（顶部导航更新为 `← 首页 | 抽签工具 | 模拟演示`）、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 指示将对话 `6a72e226-3756-49e7-ba60-dbdcae92deb4` 创建的「小小的面包」交互页设为网站初始界面，并通过 `npm run deploy` 重新部署至 Cloudflare（同时恢复此前被覆盖的 Worker API 入口，Version ID `988be834-c44e-44d9-bd17-02fd48454b73`）。
- **验证情况：** `https://824917.xyz` 实测全部返回 HTTP 200：`/`（30905 bytes，含 `draw.html` / `werewolf.html` 入口）、`/draw.html`（7084 bytes）、`/werewolf.html`（11120 bytes）、`/assets/croissant.png`（35503 bytes）、`/api/health`（`{"ok":true,"db":"d1_ok"}`）、`/api/anime/sync-status`（`total: 500`）。
- **对应 commit 编号：** `2b07a37`

## 2026-12-21（绑定自定义域名 `824917.xyz` 到 `draw-guess` Worker）

- **日期时间：** 2026-12-21 15:08
- **关联任务编号：** Route B（大陆直连自定义域名）
- **修改的文件列表：**
  - 修改：`cloudflare/wrangler.jsonc`、`docs/changelog.md`
- **修改内容与原因：** Barry 在 Cloudflare Registrar 购入 `824917.xyz`（\$0.85/年，续费同价）后，将其绑定为 `draw-guess` Worker 的 Custom Domain（`zone_id: 3c7f00d2d41d020334c3e7430560569e`，自动签发证书并创建代理 DNS `AAAA 824917.xyz -> 100::`），并同步写入 `cloudflare/wrangler.jsonc` 防止后续 `wrangler deploy` 覆盖。
- **验证情况：** Cloudflare API 确认 Zone 状态 `active`、Worker Custom Domain `enabled: true`；因域名刚注册约 2 分钟，本机 DNS 暂未生效（`DNS name does not exist`），待几分钟全球传播后复测。
- **对应 commit 编号：** `2b07a37`

## 2026-12-21（归档旧 Railway 配置并检查自定义域名）

- **日期时间：** 2026-12-21 14:28
- **关联任务编号：** Route B 收尾
- **修改的文件列表：**
  - 移动：`backend/auth-demo/railway.json` → `archive/railway.json`
  - 修改：`docs/changelog.md`
- **修改内容与原因：** 按 Barry 指示归档旧的 `railway.json`（保留可恢复副本，脱离自动检测），并检查 Cloudflare 账号下是否有可绑定给中国大陆直连的自定义域名（当前账号下无已接入域名/Zone，待 Barry 添加域名后再绑定 Custom Domain）。
- **验证情况：** `Test-Path archive/railway.json` 为 `True`；Cloudflare `GET /zones` 返回空数组 `[]`。
- **对应 commit 编号：** `1a9c01a`

## 2026-12-21（Cloudflare Workers 线上部署与全链路冒烟测试通过）

- **日期时间：** 2026-12-21 14:26
- **关联任务编号：** Route B / U-11
- **修改的文件列表：**
  - 修改：`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** Barry 完成 `wrangler login`、远端 D1 500 条种子导入与 `npm run deploy` 后，对线上 `https://draw-guess.smallmianbao.workers.dev` 执行全链路冒烟测试并清理测试脏数据。
- **验证情况：**
  - 远端 D1 `draw-guess-db`：`anime_characters = 500`
  - 读路径（PowerShell 系统代理）：`GET /api/health`（200 `d1_ok`）、`/`（200）、`/werewolf.html`（200）、`/api/anime/sync-status`（200 `total: 500`）、`/api/anime/library?keyword=Levi&count=3`（200 `total: 1`）、`/api/anime/random?count=3`（200）
  - 写路径：`POST /api/anime/sync`（501）；抽签建房/加房/抽签/管理员登录(200/403)/重置/离开删房全通过；Auth 注册/登录(200)/错密(401)全通过；狼人杀非法配置(400)/建房/加房/开局(内置词直进讨论)/`+30`拒绝(400)/`-30`允许(200)/白板知情/结束讨论/提前推进(409)全通过
  - 备注：Node `undici` 默认不走 Windows 系统代理导致直连超时，改用 PowerShell `Invoke-WebRequest` 验证通过；提示国内玩家直连 `*.workers.dev` 可能不稳定，后续可按需绑定自定义域名。
- **对应 commit 编号：** `1a9c01a`

## 2026-12-21（完成 Cloudflare Workers + D1 迁移代码与本地全链路验证）

- **日期时间：** 2026-12-21 12:01
- **关联任务编号：** Route B（Cloudflare 迁移）
- **修改的文件列表：**
  - 新增：`cloudflare/package.json`、`cloudflare/package-lock.json`、`cloudflare/wrangler.jsonc`、`cloudflare/migrations/0001_init.sql`、`cloudflare/seeds/anime_seed.sql`
  - 新增：`cloudflare/src/index.js`、`cloudflare/src/lib/werewolf-rules.js`、`cloudflare/src/lib/password.js`、`cloudflare/src/routes/draw.js`、`cloudflare/src/routes/werewolf.js`、`cloudflare/src/routes/anime.js`
  - 新增：`cloudflare/scripts/seed-anime.mjs`、`cloudflare/scripts/smoke-local.mjs`
  - 修改：`docs/decisions.md`、`docs/downloads.md`、`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 确认的 Route B 计划新增独立 `cloudflare/` Workers 工程（保留原 `backend/auth-demo/` 不动），实现全部 28 个 HTTP 端点迁移到 Hono + D1：抽签 7 接口 + `/api/health` + Auth 2 接口（零依赖 Web Crypto PBKDF2）+ 狼人杀 14 接口（D1 原子条件更新 `last_consumed_phase_key` 实现跨实例幂等，完整对齐 `docs/code_artifact.md`）+ 动漫角色库 4 接口（500 条 JSON 种子离线导入 D1，`POST /api/anime/sync` 返回 501）。通过 Cloudflare MCP 在 `1162051697@qq.com` 账号下创建远端 D1 `draw-guess-db`（`6e1ebc2e-a8e1-4856-936d-a3b45345c7c6`，APAC）并执行 18 条建表 SQL。并在本地冒烟测试中修复了 D1 外键约束下 `/leave` 删房顺序（先删子表再删主表）。
- **验证情况：**
  - `npx wrangler deploy --dry-run`：**通过**（Total Upload 131.27 KiB / gzip 28.36 KiB，11 静态资源，`env.DB` + `env.ASSETS` 绑定正常）
  - 本地 D1 迁移 + 500 条种子导入：`SELECT COUNT(*) FROM anime_characters` 返回 `500`
  - 纯函数单测（`werewolf-rules.js` + `password.js`）：**ALL PURE UNIT TESTS PASSED**
  - `wrangler dev --local` 冒烟测试（`scripts/smoke-local.mjs`）：**ALL LOCAL WORKER SMOKE TESTS PASSED**（覆盖健康检查、静态资源、动漫库查询/随机/501、抽签全生命周期、Auth 注册/登录/拒登、狼人杀核心流程）
  - 远端种子导入与线上 `wrangler deploy`：**未测试（Not Tested）**（本机 `wrangler` 未登录，见 `docs/untested.md` U-11）
- **对应 commit 编号：** `8effc08`

## 2026-12-21（Bangumi 默认优先镜像源 + 保留官方源回退）

- **日期时间：** 2026-12-21 11:48
- **关联任务编号：** 无（Barry 明确指示使用第三方镜像源并保留官方源）
- **修改的文件列表：**
  - 修改：`backend/auth-demo/sync-bangumi.js`、`.env.example`、`docs/changelog.md`
- **修改内容与原因：** 将 `sync-bangumi.js` 改为默认按 `[https://api.bangumi.lol, https://api.bgm.tv]` 顺序尝试（失败自动切换到下一个源），同步更新 `.env.example` 默认值为 `https://api.bangumi.lol`。
- **验证情况：** `node --check backend/auth-demo/sync-bangumi.js` 通过（exit 0）；实际外网同步未测试（Not Tested，见 `docs/untested.md` U-07）。
- **对应 commit 编号：** `33f6395`（注：本次 `git add -A` 一并纳入了工作区中同步存在的 `web/werewolf.css`、`web/werewolf.html`、`web/werewolf.js` 改动）

## 2026-12-21（切换动漫角色同步源为 Bangumi API v0 并改为异步同步）

- **日期时间：** 2026-12-21 11:46
- **关联任务编号：** 无（Barry 明确指示使用 Bangumi API）
- **修改的文件列表：**
  - 新增：`backend/auth-demo/sync-bangumi.js`
  - 修改：`backend/auth-demo/anime-routes.js`、`.env.example`、`docs/changelog.md`、`docs/untested.md`
- **修改内容与原因：**
  1. 新增 `sync-bangumi.js`：接入 Bangumi API v0，支持 `BANGUMI_API_BASE`（默认 `https://api.bgm.tv`，可切为镜像如 `https://api.bangumi.lol`）和 `BANGUMI_USER_AGENT` 配置，拉取中文名与作品名，先写 `.tmp` 再原子替换避免损坏现有数据集。
  2. 修改 `anime-routes.js`：`POST /api/anime/sync` 从 `execSync` 阻塞调用改为异步 `spawn` + 并发锁（409）+ 失败状态记录；`GET /api/anime/sync-status` 增加 `source` / `syncing` / `last_sync_at` / `last_error`；`library` 搜索补齐 `name_cn` / `name_jp` / `anime_jp`。
  3. 更新 `.env.example` 增加 `BANGUMI_API_BASE` 与 `BANGUMI_USER_AGENT`。
- **验证情况：**
  - `node --check backend/auth-demo/sync-bangumi.js` & `anime-routes.js`：**通过（exit 0）**
  - `GET /api/anime/sync-status` 新字段正常；`library?keyword=喜屋武` 命中 `Reki Kyan`（`total: 1`）。
  - 本机连通性探测（5s 超时）：`https://api.bgm.tv` 与 `https://api.bangumi.lol` 均超时（`AbortError`）；**实际外网同步未测试（Not Tested）**，现有 500 条本地数据集保持完整未改动。
- **对应 commit 编号：** `33f6395`（注：本次 `git add -A` 一并纳入了工作区中同步存在的 `web/werewolf.css`、`web/werewolf.html`、`web/werewolf.js` 改动）

## 2026-12-21（测试动漫角色接口 U-07）

- **日期时间：** 2026-12-21 11:43
- **关联任务编号：** 无（Barry 明确指示测试接口部分并评估可替换选择）
- **修改的文件列表：**
  - 修改：`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** 使用内存 `express` 实例实测 `anime-routes.js` 的 3 个本地只读端点及限流逻辑，记录 `POST /api/anime/sync` 的 `execSync` 阻塞风险与可替换数据源方案。未改动业务代码。
- **验证情况：**
  - `GET /api/anime/sync-status`：`200`（`loaded: true, total: 500, updated_at: 2026-08-05T14:28:44.227Z`）
  - `GET /api/anime/library`（默认 / `keyword=naruto&count=5` / 无匹配 / `count=999` 截断 200）：全部 `200` 且符合预期
  - `GET /api/anime/random`（默认 10 / `count=999` 截断 100）：全部 `200` 且符合预期
  - 限流（`/api/anime/random` 30次/分）：超限后正确返回 `429`（命中 3 次）
  - `POST /api/anime/sync`：**未测试（Not Tested）**（避免触发外网请求与覆盖 `anime_characters.json`）
- **对应 commit 编号：** `33f6395`（注：本次 `git add -A` 一并纳入了工作区中同步存在的 `web/werewolf.css`、`web/werewolf.html`、`web/werewolf.js` 改动）

## 2026-12-21（统一测试非接口未测试项）

- **日期时间：** 2026-12-21 11:40
- **关联任务编号：** P3-03
- **修改的文件列表：**
  - 修改：`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 指示对除接口（`U-07`）外的未测试项统一执行测试/环境核查，并如实回写状态。
- **验证情况：**
  - `node backend/auth-demo/qa/smoke-real.mjs`：**通过（exit 0，1m33s，stderr 0 字节，完整真实服务链路通过；白板与天使均正确可见自身身份）**
  - `run_f.mjs`：**1/1 PASS（exit 0）**
  - `run_a.mjs`（22/25）、`run_b.mjs`（17/27）、`run_c/d/e.mjs`（exit 1）：失败项**全部为旧规则夹具冲突**（`blank_count=0`、「无狼+有天使」、白板不知身份、白板/天使常规黑夜杀人）
  - 语法检查 `server.js` / `web/app.js` / `werewolf-test.mjs` / `werewolf-diag.mjs`：**全部通过（exit 0）**
  - `docker compose config --quiet`：**通过（exit 0，仅 `version` 字段过时警告）**；但 Docker daemon 未启动（`docker info` exit 1），构建/运行标注 **未测试（Not Tested）**
  - Android 端：本机有 JDK 25，但缺 `google-services.json` 与 `adb`，标注 **未测试（Not Tested）**
  - `U-07` 动漫角色接口：按 Barry 指示跳过，标注 **未测试（Not Tested）**
- **对应 commit 编号：** `33f6395`（注：本次 `git add -A` 一并纳入了工作区中同步存在的 `web/werewolf.css`、`web/werewolf.html`、`web/werewolf.js` 改动）

## 2026-12-21（对齐 run_regression.mjs 与未完成事项）

- **日期时间：** 2026-12-21 11:37
- **关联任务编号：** P1-W01c / P0-06
- **修改的文件列表：**
  - 修改：`backend/auth-demo/qa/run_regression.mjs`
  - 修改：`DEVPLAN.md`、`docs/decisions.md`、`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** 按 Barry 指示以新规则 `docs/code_artifact.md` 为准对齐 `run_regression.mjs`：`REG-01` 改为狼杀制造死亡白板（因新规则禁白板常规黑夜杀人）；`REG-03` 改为验证不重复重置终局且轮次正常递增 `r2..r5`。按 Barry 指示关闭 `P0-06` 与 `U-10`（暂不考虑 `admin_password` 存储安全问题），新增决策 `D-13`。
- **验证情况：**
  - `node backend/auth-demo/qa/run_regression.mjs`：**通过（7/7 PASS, exit 0）**
  - `node backend/auth-demo/qa/run_rules_v2.mjs`：**通过（10/10 PASS, exit 0）**
  - `node backend/auth-demo/qa/run_guards.mjs`：**通过（1/1 PASS, exit 0）**
- **对应 commit 编号：** `e77410d`

## 2026-12-21（完成依赖确认、规则专项验证与全量提交准备）

- **日期时间：** 2026-12-21 11:36
- **关联任务编号：** P1-W01b / P1-W01c
- **修改的文件列表：**
  - 修改：`backend/auth-demo/qa/lib.mjs`（适配无天使局不再调用 `set-words`、默认 3 词）
  - 新增：`backend/auth-demo/qa/run_rules_v2.mjs`（`docs/code_artifact.md` 最终版规则 10 项专项验证）
  - 修改：`DEVPLAN.md`、`docs/untested.md`、`docs/changelog.md`
- **修改内容与原因：** 经 Barry 同意后在 `backend/auth-demo` 执行 `npm install --no-audit --no-fund`（返回 `up to date`），随后实测前端守卫与最终版规则专项测试，并更新未测试清单与开发计划。按 Barry 指示将 `g:\邹熙\darw` 当前全部改动提交至 Git（不 push）。
- **验证情况：**
  - `node backend/auth-demo/qa/run_guards.mjs`：**通过（1/1 PASS, exit 0）**
  - `node backend/auth-demo/qa/run_rules_v2.mjs`：**通过（10/10 PASS, exit 0）**
  - `run_regression.mjs`、`smoke-real.mjs` 等其余旧脚本：**未测试（Not Tested）**（仍记录在 `docs/untested.md`）
- **对应 commit 编号：** `d9e374d`

## 2026-12-21（按 code_artifact.md 修改狼人杀前后端规则实现）

- **日期时间：** 2026-12-21 11:32
- **关联任务编号：** P1-W01b
- **修改的文件列表：**
  - 修改：`backend/auth-demo/werewolf-routes.js`
  - 修改：`web/werewolf.html`
  - 修改：`web/werewolf.js`
  - 修改：`DEVPLAN.md`、`docs/changelog.md`、`docs/untested.md`
- **修改内容与原因：** 对照最终版规则 `docs/code_artifact.md` 完成 10 项合规修改：
  1. 身份配置校验（`validateRoleConfig` + 前端 `validateRoleConfigUI`/`syncRoleConfigUI`）：`白板=1`、`天使∈{0,1}`、`总人数≥4`、`狼<平民+天使`、禁用「无狼+有天使」（无狼自动锁定天使为 0）。
  2. 白板知情权：`roleVisible` 加入 `blank`；白板 `word` 仅显示 `blank_hint`。
  3. 常规黑夜权限：`/me` 的 `can_night_act` 在常规 `night` 仅对 `wolf`/`civilian` 开放；`/kill` 后端增加禁止选自己（`name === target`）与常规黑夜拦截 `angel`/`blank`；前端仅在 `can_night_act` 为真时显示黑夜行动面板。
  4. 设词机制：有天使时改为 3 词（狼人词、平民词、白板提示词，`civilian_hint` 仅作兼容保留）；无天使时由内置词库 `BUILTIN_WORD_BANK` 随机抽词直接进入 `discussion`，避免参与游戏的房主提前知晓词组。
  5. 讨论时间：后端 `/adjust-discussion` 拒绝 `+30` 延后，前端移除 `+30秒` 按钮。
  6. 白板猜词：白名单移除 `"endgame"`（终局关闭主动入口）；新增纯本地零依赖 `normalizeWord`（去空格 + 小写 + 常见繁简映射）；有狼局不区分狼/民词顺序；无狼局仅需猜平民词；猜错与 `blank_guess` 超时均改为先置白板死亡再调用 `checkWinCondition` 重判胜负。
  7. 胜负与终局判定：`checkWinCondition` 阈值改为 `players.length >= 7 ? 3 : 2`；平民胜利要求 `aliveW.length === 0 && aliveB.length === 0 && aliveCA.length > 0`（覆盖无狼局）；终局触发补齐 `aliveB.length > 0`。
- **验证情况：**
  - `node --check backend/auth-demo/werewolf-routes.js`：通过（exit 0）。
  - `node --check web/werewolf.js`：通过（exit 0）。
  - `node backend/auth-demo/qa/run_guards.mjs`：**未测试（Not Tested）** — `backend/auth-demo/node_modules` 为空，缺失 `express`（按 §12.2 测试过程不安装依赖，已登记 `docs/untested.md`）。
- **对应 commit 编号：** `d9e374d`

## 2026-12-21（替换狼人杀规则文件 + 合规审计）

- **日期时间：** 2026-12-21 11:30
- **关联任务编号：** P1-W01 / P1-W01b
- **修改的文件列表：**
  - 删除：`docs/狼人杀规则.md`
  - 修改：`DEVPLAN.md`、`docs/decisions.md`、`docs/changelog.md`
  - 引用基准：`docs/code_artifact.md`（未改动）
- **修改内容与原因：** 按 Barry 指示删除旧规则 `docs/狼人杀规则.md`，将现行规则切换为 `docs/code_artifact.md`；并静态对照审计 `backend/auth-demo/werewolf-routes.js`、`web/werewolf.js`、`web/werewolf.html`，识别出多处不符合项（已记入 `DEVPLAN.md` P1-W01b）。
- **验证情况：** 未测试（Not Tested）— 仅做静态代码审查与文档更新，未启动服务或运行测试脚本。
- **对应 commit 编号：** `d9e374d`

## 2026-12-21（盘点与补齐规范记录文档）

- **日期时间：** 2026-12-21 10:43（本地盘点）
- **关联任务编号：** 无（Barry 指示：按 `SYSTEM_GLOBAL.md` 规范补齐 `darw` 项目已有进度的规划与记录文件）
- **修改的文件列表：**
  - 新增：`DEVPLAN.md`
  - 新增：`docs/decisions.md`
  - 新增：`docs/changelog.md`
  - 新增：`docs/downloads.md`
  - 新增：`docs/untested.md`
- **修改内容与原因：** 原仓库缺少符合 `SYSTEM_GLOBAL.md` 规范的开发计划与记录文件（仅存在早期 `docs/draw lots计划.txt` 与 2 行 `README.md`）。基于现有目录、代码与 Git 历史如实补齐上述 5 份记录文档，未改动任何业务代码或规范文件。
- **验证情况：** 未测试（Not Tested）— 仅新增 Markdown 记录文档，未运行任何代码测试或安装依赖。
- **对应 commit 编号：** `d9e374d`

## 当前工作区未提交代码/配置改动快照（盘点记录）

- **日期时间：** 2026-12-21（快照记录，改动实际发生时间以文件修改时间为准：2026-08-04 ~ 2026-08-16）
- **关联任务编号：** P0-04 / P1-03 / P1-W01 / P2-01 / P3-02
- **修改的文件列表：**
  - 修改：`.gitignore`、`backend/auth-demo/package.json`、`backend/auth-demo/server.js`、`ngrok.log`、`web/app.css`、`web/app.js`、`web/index.html`
  - 未跟踪：`.dockerignore`、`.env.example`、`docker-compose.yml`、`backend/Dockerfile`、`backend/auth-demo/anime-routes.js`、`backend/auth-demo/sync-anilist.js`、`backend/auth-demo/werewolf-diag.mjs`、`backend/auth-demo/werewolf-test.mjs`、`docs/狼人杀规则.md`、`draw-lots-function.drawio`、`draw-lots-mindmap.drawio`、`web/werewolf-demo.html`、`web/werewolf.css`、`_qa_test.xlsx`、`backend/auth-demo/qa/_commit_msg_g1.txt`~`_commit_msg_g4.txt`
- **修改内容与原因：** 包括 Docker 部署配置、抽签后端切换到 `game_data.db` 并增加房间管理密码与重置轮次字段、挂载狼人杀与动漫角色路由、前端样式与逻辑更新等（未逐行复核全部前端改动）。
- **验证情况：** 未测试（Not Tested）— 本次仅盘点文件与差异，未启动服务或运行测试。
- **对应 commit 编号：** `d9e374d`

## 历史 Git 提交摘要

| 日期 | 关联任务编号 | Commit | 内容说明 | 验证情况（本次盘点状态） |
|---|---|---|---|---|
| 2026-09-25 | P1-W14 | `483e97c` | `test(QA): 新增 GUARD-01 DEF-08 前端守卫用例` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W13 | `6870234` | `fix(DEF-08): 前端为出局玩家渲染全场身份视图, 活人视图保持不可见` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W12 | `f82959b` | `fix(QA): smoke-real.mjs 按真实客户端时序等待阶段到期后再推进` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W11 | `97c7a59` | `test(QA): C16/D5 断言位改正 + 夹具按真实客户端时序推进 + 新增 REG-04b` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W10 | `c438a0e` | `fix(DEF-21): advance-phase 增加阶段未到期守卫 (修法A)` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W09 | `70da27c` | `fix(QA): smoke-real.mjs 硬编码日志路径改为脚本目录相对路径` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W08 | `ef549e2` | `chore(qa): 补入回滚/修复工具与基线锚点元数据` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W07 | `e06407d` | `test(REG): 新增 DEF-01~05 回归用例 run_regression.mjs` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W06 | `a8d7a49` | `fix(DEF-07,08): 白板死亡对外显示身份 + 死者可见全场身份` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W05 | `e671a0a` | `fix(DEF-05): advance-phase 增加阶段实例幂等, 消除多客户端并发重复推进` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W04 | `fe9a168` | `fix(DEF-04): 投票第2轮启用独立票池, 修复平票重投与弃票失效` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W03 | `09ef2ae` | `fix(DEF-01,02,06): 猜词入口增加存活校验与阶段白名单` | 未测试（Not Tested，本次未重跑） |
| 2026-09-25 | P1-W02 | `42f7d59` | `chore: 建立狼人杀基线锚点 (修复前状态)` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-03 | `50bd4c0` | `添加一键启动脚本` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-02 | `12d6263` | `添加 Railway 部署配置` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-02 | `73796bc` | `排除 SQLite 数据库文件` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-02 / P1-02 | `021a2ff` | `云端联机版：SQLite 数据库 + 统一 SPA 界面 + Railway 部署就绪` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-01 | `ab65ddf` | `Merge branch 'main' of https://github.com/Siuml/draw-guess` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-01 | `7bc8582` | `Initial commit` | 未测试（Not Tested，本次未重跑） |
| 2026-07-30 | P0-01 | `a7887f4` | `Initial commit: 抽签工具项目 - 网页版 + Android + 后端` | 未测试（Not Tested，本次未重跑） |
