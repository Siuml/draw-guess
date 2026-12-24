# my-web-game

> 原仓库名：`draw-guess`。集成多款纯线上聚会/团建小游戏与工具的 Web 项目，基于 **Cloudflare Workers + Hono + D1** 与零构建前端（`web/`）部署于 `https://824917.xyz/`。

## 在线功能模块

| 模块 | 页面路径 | 说明 |
| --- | --- | --- |
| 初始首页（小小的面包） | `/` (`web/index.html`) | 交互式烘焙面包漂浮首页，左下角提供各子模块入口 |
| 命悬一线 · 二次元线（Ito） | `/ito` (`web/ito.html`) | 纯线上 2–10 人团建推理游戏，含 5 套独立题库、16 种动物 Q 版形象、Three.js 3D 中世纪酒馆牌桌与领奖台、自动倒计时与双可选规则 |
| 狼人杀 | `/werewolf.html` | 复古案卷风（Nocturne Archive）线上狼人杀 |
| 抽签工具 | `/draw.html` | 活动抽签与分组工具 |

## 仓库目录结构

```text
.
├── cloudflare/                  # Cloudflare Workers + D1 主部署工程（线上生产环境）
│   ├── src/
│   │   ├── index.js             # Hono 入口，挂载所有 API 与静态资源
│   │   ├── routes/
│   │   │   ├── ito.js           # 命悬一线房间、提交、排序、竞猜、配对、结算接口
│   │   │   ├── anime.js         # 动漫角色检索与玩家新增入库接口
│   │   │   ├── werewolf.js      # 狼人杀接口
│   │   │   └── draw.js          # 抽签与登录接口
│   │   └── lib/
│   │       ├── ito-rules.js     # 命悬一线题库、校验、评分与偏差值纯函数
│   │       ├── werewolf-rules.js
│   │       └── password.js
│   ├── migrations/              # D1 数据库迁移（0001_init ~ 0007_ito_avatar_color）
│   ├── seeds/                   # 离线种子数据（anime_seed.sql，含中文名）
│   ├── scripts/                 # 工具与测试脚本（test-ito-rules.mjs、fill-anime-cn.mjs 等）
│   ├── wrangler.jsonc           # Workers 绑定与自定义域名配置（824917.xyz）
│   └── package.json
│
├── web/                         # 零构建前端静态资源（由 Workers ASSETS 托管）
│   ├── index.html               # 站点初始首页（小小的面包 + 导航入口）
│   ├── ito.html / ito.css / ito.js
│   ├── ito-avatars.js           # 16 种动物 Q 版 SVG 形象与换色系统
│   ├── ito-scene3d.js           # Three.js 程序化 3D 中世纪酒馆牌桌与领奖台
│   ├── werewolf.html / werewolf.css / werewolf.js
│   ├── draw.html / app.css / app.js / script.js / style.css
│   ├── assets/                  # 首页水彩配图
│   └── vendor/
│       └── three.module.min.js  # 本地托管 Three.js 0.170.0
│
├── docs/                        # 项目文档与记录
│   ├── 命悬一线-二次元线-游戏规则.md
│   ├── changelog.md             # 变更日志
│   ├── decisions.md             # 决策记录
│   └── untested.md              # 待测项记录
│
├── backend/                     # 历史 Node.js / Express 后端与 QA 脚本
├── android/                     # 历史 Android 端工程
└── archive/                     # 已归档旧部署配置（railway.json）
```

## 本地开发与验证

```bash
cd cloudflare
npm install
npx wrangler d1 migrations apply draw-guess-db --local
npx wrangler dev --local --port 8787
```

单元测试与构建预检：

```bash
node --test cloudflare/scripts/test-ito-rules.mjs
cd cloudflare && npm run check
```
