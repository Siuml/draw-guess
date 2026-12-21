# 未测试清单（untested.md）

> 依据 `SYSTEM_GLOBAL.md` §12.2 建立。以下项目在本次盘点（2026-12-21）中均**未实际运行**，全部标注为 **`未测试（Not Tested）`**；待后续实测通过后再移除对应条目。

| 编号 | 模块 / 脚本 | 状态 | 原因 / 说明 |
|---|---|---|---|
| U-02 | `backend/auth-demo/qa/run_regression.mjs` | 未测试（Not Tested） | 脚本夹具部分用例仍基于旧规则（4词、阈值3、`DEF-03` 裁决等），需后续按 `docs/code_artifact.md` 对齐 |
| U-03 | `backend/auth-demo/qa/smoke-real.mjs` | 未测试（Not Tested） | 本次未启动真实服务与冒烟测试 |
| U-04 | `backend/auth-demo/qa/run_a.mjs` ~ `run_f.mjs` | 未测试（Not Tested） | 本次未运行 |
| U-05 | `backend/auth-demo/werewolf-test.mjs` / `werewolf-diag.mjs` | 未测试（Not Tested） | 本次未运行 |
| U-06 | 抽签 Web 端（工作区未提交的 `server.js` + `web/app.js` / `app.css` / `index.html`） | 未测试（Not Tested） | 未启动服务与端到端联测 |
| U-07 | 动漫角色接口 `backend/auth-demo/anime-routes.js` | 未测试（Not Tested） | 未运行接口测试 |
| U-08 | Docker 构建与运行（`docker-compose.yml` + `backend/Dockerfile`） | 未测试（Not Tested） | 未构建镜像或启动容器 |
| U-09 | Android 端编译与真机联机测试 | 未测试（Not Tested） | 未检查 Firebase `google-services.json` 与 Android 构建环境 |
| U-10 | `server.js` 中 `admin_password` 与权鉴边界（含明文存储风险复核） | 未测试（Not Tested） | 仅发现差异中存在 `admin_password` 字段，尚未做安全复核与测试 |
