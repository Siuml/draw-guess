# DEVPLAN — draw-guess（darw）开发计划与进度记录

> 说明：本文件依据系统级通用开发规范（`SYSTEM_GLOBAL.md` §3、§14、§14.1）建立，仅基于 `g:\邹熙\darw` 仓库现有代码、文档与 Git 历史如实盘点生成，不包含推测性结论。
>
> **当前分支：** `codex/werewolf-fix-def-01-02-04-05-06`（另有 `main`、`origin/main`）
> **盘点日期：** 2026-12-21
> **历史规划文件：** [docs/draw lots计划.txt](docs/draw%20lots计划.txt)、[docs/draw lots.txt](docs/draw%20lots.txt)、[docs/code_artifact.md](docs/code_artifact.md)（现行狼人杀规则，已替代并删除原 `docs/狼人杀规则.md`）

---

## 1. 项目概览

- **项目名称：** `draw-guess`（抽签工具 / 含狼人杀模式与动漫角色模块）
- **现有模块：**
  - **后端：** `backend/auth-demo/`（Node.js ESM + Express + `sql.js` SQLite，`game_data.db`；另有可选 MySQL 登录演示逻辑与 `anime-routes.js`、`werewolf-routes.js`）
  - **Web 前端：** `web/`（统一 SPA：`index.html`、`app.js`、`app.css`；狼人杀前端：`werewolf.html`、`werewolf.js`、`werewolf.css`；演示页：`group-demo.html`、`werewolf-demo.html`）
  - **Android 端（早期骨架）：** `android/`（Kotlin + Firebase Firestore 方案，见 [docs/draw lots.txt](docs/draw%20lots.txt)）
  - **部署与启动：** `启动抽签工具.bat`、`backend/auth-demo/railway.json`、`docker-compose.yml`（未提交）、`backend/Dockerfile`（未提交）、`.env.example`（未提交）
  - **QA / 回归脚本：** `backend/auth-demo/qa/`（含基线快照、回滚工具、`run_a`~`run_f`、`run_regression.mjs`、`run_guards.mjs`、`smoke-real.mjs`）

---

## 2. 任务清单（按优先级分层）

### P0 基础可靠

- [x] **P0-01** 初始化仓库（Web + Android + 后端基础框架） — `a7887f4` / `7bc8582` / `ab65ddf`（2026-07-30）
- [x] **P0-02** 云端联机版后端基础设施：SQLite（`sql.js`）+ 统一 SPA + Railway 部署配置 — `021a2ff`、`73796bc`、`12d6263`（2026-07-30）
- [x] **P0-03** Windows 一键启动脚本 `启动抽签工具.bat` — `50bd4c0`（2026-07-30）
- [ ] **P0-04** 整理并提交当前工作区未提交的工程配置改动（`.gitignore`、`.dockerignore`、`.env.example`、`docker-compose.yml`、`backend/Dockerfile`、`backend/auth-demo/package.json`、`backend/auth-demo/server.js`）
- [ ] **P0-05** 清理/确认仓库根目录临时与调试残留文件（`_qa_test.xlsx`、`ngrok*.log`、`server-*.log`、`backend/auth-demo/cloudflared.*.log`、`backend/auth-demo/data/data.db`、`backend/auth-demo/data/werewolf.db`、`qa/_commit_msg_*.txt`）
- [x] **P0-06** （已跳过）`admin_password` 存储安全复核 — 按 Barry 2026-12-21 明确指示不需要考虑存储安全问题（见 D-13）

### P1 核心功能 — 抽签工具（Draw Lots）

- [x] **P1-01** 基础抽签与 Excel 导入功能（据 [docs/draw lots计划.txt](docs/draw%20lots计划.txt) 记录已完成）
- [x] **P1-02** Web 房间制抽签联机版（创建房间 / 加入房间 / 素材上传 / 轮次记录） — `021a2ff`（2026-07-30）
- [ ] **P1-03** 工作区抽签端增强改动待确认与提交：`server.js`（切换 `game_data.db`、增加 `admin_password` 与 `reset_round_num` 列及权限脱敏逻辑）、`web/app.js`、`web/app.css`、`web/index.html`
- [ ] **P1-04** Android 端联机方案落地与验证（当前仅有工程文件，Firebase `google-services.json` 与真机联测状态未确认）

### P1 核心功能 — 狼人杀模式（Werewolf）

- [x] **P1-W01** 狼人杀规则文档替换为最终版 [docs/code_artifact.md](docs/code_artifact.md)，已按 Barry 指示删除原 `docs/狼人杀规则.md`（未提交）
- [x] **P1-W01b** 对照最终版规则 [docs/code_artifact.md](docs/code_artifact.md) 完成代码修改与专项实测（`run_guards.mjs` 1/1 PASS、`run_rules_v2.mjs` 10/10 PASS；`qa/lib.mjs` 已适配 3 词与无天使自动抽词） — `d9e374d`
- [x] **P1-W01c** 已将 `qa/run_regression.mjs` 对齐到最终版规则 [docs/code_artifact.md](docs/code_artifact.md) 并复跑通过（旁观者/上帝手动设词暂保留为 P2 可选增强）
- [x] **P1-W02** 建立狼人杀修复前基线锚点 — `42f7d59`（2026-09-25）
- [x] **P1-W03** 修复 DEF-01/02/06：猜词入口增加存活校验与阶段白名单 — `09ef2ae`（2026-09-25）
- [x] **P1-W04** 修复 DEF-04：投票第 2 轮启用独立票池，修复平票重投与弃票失效 — `fe9a168`（2026-09-25）
- [x] **P1-W05** 修复 DEF-05：advance-phase 增加阶段实例幂等，消除多客户端并发重复推进 — `e671a0a`（2026-09-25）
- [x] **P1-W06** 修复 DEF-07/08：白板死亡对外显示身份 + 死者可见全场身份 — `a8d7a49`（2026-09-25）
- [x] **P1-W07** 新增 DEF-01~05 回归用例 `run_regression.mjs` — `e06407d`（2026-09-25）
- [x] **P1-W08** 补入回滚/修复工具与基线锚点元数据 — `ef549e2`（2026-09-25）
- [x] **P1-W09** `smoke-real.mjs` 日志路径改为脚本目录相对路径 — `70da27c`（2026-09-25）
- [x] **P1-W10** 修复 DEF-21：advance-phase 增加阶段未到期守卫（修法A） — `c438a0e`（2026-09-25）
- [x] **P1-W11** 测试夹具与断言修正：C16/D5 断言位改正 + 真实时序推进 + 新增 REG-04b — `97c7a59`（2026-09-25）
- [x] **P1-W12** `smoke-real.mjs` 按真实客户端时序等待阶段到期后再推进 — `f82959b`（2026-09-25）
- [x] **P1-W13** 修复 DEF-08 前端：为出局玩家渲染全场身份视图，活人视图保持不可见 — `6870234`（2026-09-25）
- [x] **P1-W14** 新增 GUARD-01 DEF-08 前端守卫用例 `run_guards.mjs` — `483e97c`（2026-09-25）
- [x] **P1-W15** 确认并合并分支 `codex/werewolf-fix-def-01-02-04-05-06` 到 `main`（已 Fast-forward 至 `6b9505e`，未 push）
- [x] **P1-W16** 复核 `REG-05a` 与 `DEF-03` — 已在对齐版 `run_regression.mjs` 中实测通过（7/7 PASS）

### P2 增强能力

- [ ] **P2-01** 动漫角色模块（`backend/auth-demo/anime-routes.js`、`sync-anilist.js`、`data/anime_characters.json`）— 当前为未跟踪文件，待确认范围边界与是否纳入主线
- [ ] **P2-02** 需求池（来自 [docs/draw lots计划.txt](docs/draw%20lots计划.txt)）：内置语音、可调语音时长、申请开麦与投票通过开麦
- [ ] **P2-03** 需求池（来自 [docs/draw lots计划.txt](docs/draw%20lots计划.txt)）：白板提示（如 Excel 第一行作为白板提示/人名等）

### P3 评估与交付

- [ ] **P3-01** 完善根目录 `README.md`（当前仅 2 行占位，未覆盖启动方式、环境变量、测试方法、模块说明）
- [ ] **P3-02** 整理设计流程图与思维导图（`draw-lots-function.drawio`、`draw-lots-mindmap.drawio`，当前未跟踪）
- [ ] **P3-03** 运行并记录完整的 QA 回归与冒烟测试结果（详见 [docs/untested.md](docs/untested.md)）

### P4 非核心 / 想法区

- 暂无新增已审批事项；后续新想法记录在此处，待 P0–P3 稳定后再评估。

---

## 3. 完成记录（按 Git 历史倒序）

| 日期 | 关联任务 | Commit | 说明 |
|---|---|---|---|
| 2026-09-25 | P1-W14 | `483e97c` | `test(QA): 新增 GUARD-01 DEF-08 前端守卫用例` |
| 2026-09-25 | P1-W13 | `6870234` | `fix(DEF-08): 前端为出局玩家渲染全场身份视图, 活人视图保持不可见` |
| 2026-09-25 | P1-W12 | `f82959b` | `fix(QA): smoke-real.mjs 按真实客户端时序等待阶段到期后再推进` |
| 2026-09-25 | P1-W11 | `97c7a59` | `test(QA): C16/D5 断言位改正 + 夹具按真实客户端时序推进 + 新增 REG-04b` |
| 2026-09-25 | P1-W10 | `c438a0e` | `fix(DEF-21): advance-phase 增加阶段未到期守卫 (修法A)` |
| 2026-09-25 | P1-W09 | `70da27c` | `fix(QA): smoke-real.mjs 硬编码日志路径改为脚本目录相对路径` |
| 2026-09-25 | P1-W08 | `ef549e2` | `chore(qa): 补入回滚/修复工具与基线锚点元数据` |
| 2026-09-25 | P1-W07 | `e06407d` | `test(REG): 新增 DEF-01~05 回归用例 run_regression.mjs` |
| 2026-09-25 | P1-W06 | `a8d7a49` | `fix(DEF-07,08): 白板死亡对外显示身份 + 死者可见全场身份` |
| 2026-09-25 | P1-W05 | `e671a0a` | `fix(DEF-05): advance-phase 增加阶段实例幂等, 消除多客户端并发重复推进` |
| 2026-09-25 | P1-W04 | `fe9a168` | `fix(DEF-04): 投票第2轮启用独立票池, 修复平票重投与弃票失效` |
| 2026-09-25 | P1-W03 | `09ef2ae` | `fix(DEF-01,02,06): 猜词入口增加存活校验与阶段白名单` |
| 2026-09-25 | P1-W02 | `42f7d59` | `chore: 建立狼人杀基线锚点 (修复前状态)` |
| 2026-07-30 | P0-03 | `50bd4c0` | `添加一键启动脚本` |
| 2026-07-30 | P0-02 | `12d6263` | `添加 Railway 部署配置` |
| 2026-07-30 | P0-02 | `73796bc` | `排除 SQLite 数据库文件` |
| 2026-07-30 | P0-02 / P1-02 | `021a2ff` | `云端联机版：SQLite 数据库 + 统一 SPA 界面 + Railway 部署就绪` |
| 2026-07-30 | P0-01 | `ab65ddf` | `Merge branch 'main' of https://github.com/Siuml/draw-guess` |
| 2026-07-30 | P0-01 | `7bc8582` | `Initial commit` |
| 2026-07-30 | P0-01 | `a7887f4` | `Initial commit: 抽签工具项目 - 网页版 + Android + 后端` |

---

## 4. 当前工作区未提交变更快照（2026-12-21）

- **已修改未暂存（7）：**
  - `.gitignore`
  - `backend/auth-demo/package.json`
  - `backend/auth-demo/server.js`（数据库文件由 `data.db` 切换为 `game_data.db`、新增 `admin_password` 与 `reset_round_num` 列、`setupWerewolfRoutes` 与 `setupAnimeRoutes` 挂载等）
  - `ngrok.log`
  - `web/app.css`
  - `web/app.js`
  - `web/index.html`
- **未跟踪（18）：**
  - 配置/部署：`.dockerignore`、`.env.example`、`docker-compose.yml`、`backend/Dockerfile`
  - 代码/脚本：`backend/auth-demo/anime-routes.js`、`backend/auth-demo/sync-anilist.js`、`backend/auth-demo/werewolf-diag.mjs`、`backend/auth-demo/werewolf-test.mjs`、`web/werewolf-demo.html`、`web/werewolf.css`
  - 文档/图示：`docs/code_artifact.md`（现行规则）、`draw-lots-function.drawio`、`draw-lots-mindmap.drawio`（原 `docs/狼人杀规则.md` 已删除）
  - 临时/待清理：`_qa_test.xlsx`、`backend/auth-demo/qa/_commit_msg_g1.txt`~`_commit_msg_g4.txt`
