# 登录/注册演示（Node + MySQL）

## 功能

- **登录**：账号支持 **用户名或邮箱**；密码 **≥6 位**
- **注册**：用户名、邮箱、密码、确认密码；用户名/邮箱 **唯一**（不允许重复）
- **检索**：提供 `/api/users?q=`，从 MySQL 中模糊检索用户（演示“数据库可检索”）

## 1) 准备 MySQL 数据库

在 MySQL 里执行（示例）：

```sql
CREATE DATABASE IF NOT EXISTS draw_lots
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;
USE draw_lots;
SOURCE schema.sql;
```

> 你也可以用 Navicat / DBeaver 导入 `schema.sql`。

## 2) 配置环境变量

复制一份环境变量文件：

- 将 `.env.example` 复制为 `.env`
- 修改其中的 `DB_USER / DB_PASSWORD`

## 3) 安装依赖并启动

在 `auth-demo` 目录下运行：

```bash
npm install
npm run dev
```

然后打开浏览器访问：

- `http://localhost:5179`

## 4) 接口说明

- `POST /api/register`
  - body: `{ username, email, password, confirmPassword }`
- `POST /api/login`
  - body: `{ identifier, password }`
- `GET /api/users?q=关键词`

