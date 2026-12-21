# 设计决策记录（decisions.md）

> 本文件仅记录从 `g:\邹熙\darw` 仓库现有代码、配置与 Git 提交历史中可直接核实的已定决策。修改任何已定决策前需先经 Barry 确认。

| 编号 | 决策 | 理由 / 背景 | 出处 |
|---|---|---|---|
| D-01 | 联机抽签 Web 后端采用 Node.js（ESM）+ Express + `sql.js`（SQLite）单进程服务 | 便于本地一键启动与 Railway / Docker 单容器部署，无需强依赖外部数据库即可运行主线功能 | `backend/auth-demo/package.json`、`021a2ff`、`docker-compose.yml` |
| D-02 | MySQL 认证库为可选组件，未配置时跳过 | 保持核心抽签与游戏功能可独立运行 | `.env.example`、`docker-compose.yml` |
| D-03 | 部署同时支持 Railway（nixpacks）与 Docker Compose（容器内数据卷持久化 `/app/data`） | 便于云端部署与本地/服务器容器化运行 | `backend/auth-demo/railway.json`、`docker-compose.yml` |
| D-04 | 狼人杀修复前建立基线锚点与可回滚副本 | 保障缺陷修复可对比、可回滚、可复现 | `42f7d59`、`ef549e2`、`backend/auth-demo/qa/baseline/` |
| D-05 | 狼人杀猜词入口增加存活校验与阶段白名单（含 `endgame`） | 修复已死亡白板或非法阶段仍可猜词导致的对局状态被改写问题（DEF-01/02/06） | `09ef2ae`、`backend/auth-demo/qa/run_regression.mjs` |
| D-06 | 狼人杀投票第 2 轮启用独立票池 | 修复平票重投与弃票失效问题（DEF-04） | `fe9a168` |
| D-07 | `advance-phase` 增加阶段实例幂等 + 阶段未到期守卫（修法 A） | 消除多客户端并发重复推进及提前推进阶段（DEF-05、DEF-21） | `e671a0a`、`c438a0e` |
| D-08 | 白板死亡对外显示身份，出局玩家可见全场身份，活人视图保持不可见 | 修复 DEF-07/08 信息可见性边界 | `a8d7a49`、`6870234` |
| D-09 | Android 端历史方案采用 Kotlin + Firebase Firestore | 早期移动端联机原型方案（目前仓库内仅保留代码骨架，需确认是否继续推进或收敛至 Web） | `docs/draw lots.txt`、`android/` |
| D-10 | `DEF-03` 暂不修复，`REG-03` 仅作特征化测试锁定当前行为 | 依据 QA 脚本头部注释记录的上游裁决 `T-09` | `backend/auth-demo/qa/run_regression.mjs` |
| D-11 | （待确认）抽签后端 SQLite 文件从 `data.db` 切换为 `game_data.db` 并引入 `admin_password` 与 `reset_round_num` 字段 | 当前存在于未提交工作区 `server.js`，需 Barry 确认是否作为正式变更及是否补密码哈希 | 工作区 `git diff backend/auth-demo/server.js` |
| D-12 | 狼人杀现行唯一规则文档为 `docs/code_artifact.md` | Barry 明确指示以 `code_artifact.md` 替代并删除原 `docs/狼人杀规则.md` | 2026-12-21 对话指令 |
| D-13 | 抽签端暂不考虑 `admin_password` 存储安全问题；未完成事项以新规则 `docs/code_artifact.md` 为准 | Barry 明确指示对齐未完成事项、以新规则为主、不需要考虑存储安全问题 | 2026-12-21 对话指令 |
| D-14 | 云端后端采用 Route B：Cloudflare Workers（Hono）+ D1 + Static Assets（与 `backend/auth-demo/` 并行隔离） | Barry 选定 Route B；确认安装 `wrangler` 与 `hono`、将 `/api/register` `/api/login` 一并迁入 D1（PBKDF2 零依赖哈希）、动漫角色库采用首次离线导入 500 条 JSON 种子到 D1 策略 | 2026-12-21 对话指令 & 计划确认 |
