import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import { fileURLToPath } from "url";
import path from "path";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT || 5179);

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function isValidUsername(username) {
  const u = String(username || "").trim();
  return u.length >= 2 && u.length <= 50;
}

function isValidPassword(pw) {
  return String(pw || "").length >= 6;
}

function normalizeIdentifier(identifier) {
  return String(identifier || "").trim();
}

let pool;

async function getPool() {
  if (pool) return pool;
  pool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "draw_lots",
    connectionLimit: 10,
    charset: "utf8mb4"
  });
  return pool;
}

app.get("/api/health", async (_req, res) => {
  try {
    const p = await getPool();
    await p.query("SELECT 1");
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: "db_not_ready" });
  }
});

// 注册：用户名、邮箱、密码、确认密码
app.post("/api/register", async (req, res) => {
  const { username, email, password, confirmPassword } = req.body || {};

  if (!isValidUsername(username)) {
    return res.status(400).json({ ok: false, message: "用户名长度需 2-50 位" });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ ok: false, message: "邮箱格式不正确" });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ ok: false, message: "密码至少 6 位" });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ ok: false, message: "两次密码不一致" });
  }

  const uname = String(username).trim();
  const eml = String(email).trim().toLowerCase();
  const hash = await bcrypt.hash(String(password), 10);

  try {
    const p = await getPool();
    const [result] = await p.execute(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
      [uname, eml, hash]
    );
    res.json({ ok: true, userId: result.insertId, username: uname, email: eml });
  } catch (e) {
    // 唯一索引冲突
    if (e && e.code === "ER_DUP_ENTRY") {
      const msg = String(e.message || "");
      if (msg.includes("uq_users_username")) {
        return res.status(409).json({ ok: false, message: "用户名已存在" });
      }
      if (msg.includes("uq_users_email")) {
        return res.status(409).json({ ok: false, message: "邮箱已存在" });
      }
      return res.status(409).json({ ok: false, message: "用户名或邮箱已存在" });
    }
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

// 登录：账号（用户名或邮箱）+ 密码
app.post("/api/login", async (req, res) => {
  const { identifier, password } = req.body || {};
  const idf = normalizeIdentifier(identifier);
  if (!idf) return res.status(400).json({ ok: false, message: "请输入账号（用户名或邮箱）" });
  if (!isValidPassword(password)) return res.status(400).json({ ok: false, message: "密码至少 6 位" });

  try {
    const p = await getPool();
    const [rows] = await p.execute(
      "SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1",
      [idf, String(idf).toLowerCase()]
    );

    const user = rows?.[0];
    if (!user) return res.status(401).json({ ok: false, message: "账号或密码错误" });

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ ok: false, message: "账号或密码错误" });

    // 演示版：返回用户信息（生产环境可改 JWT / Session）
    res.json({ ok: true, user: { id: user.id, username: user.username, email: user.email } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

// 简单检索：按用户名或邮箱模糊搜索（演示“数据库中检索”）
app.get("/api/users", async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) return res.json({ ok: true, users: [] });
  try {
    const p = await getPool();
    const like = `%${q}%`;
    const [rows] = await p.execute(
      "SELECT id, username, email, created_at FROM users WHERE username LIKE ? OR email LIKE ? ORDER BY id DESC LIMIT 20",
      [like, like]
    );
    res.json({ ok: true, users: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

// 静态页面服务配置
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 登录注册演示页面
app.use("/auth", express.static(path.join(__dirname, "static")));

// 抽签主页面 (web/index.html)
const webDir = path.join(__dirname, "..", "..", "web");
app.use("/", express.static(webDir));

// 抽签 API 端点
// 简单随机抽签（不依赖数据库）
app.post("/api/draw", (req, res) => {
  const { items, allowDuplicate = false } = req.body || {};
  
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ ok: false, message: "请提供有效的素材列表" });
  }
  
  const pool = allowDuplicate ? items : items.filter(item => item.available !== false);
  if (!pool.length) {
    return res.status(400).json({ ok: false, message: "没有可用的素材" });
  }
  
  const idx = Math.floor(Math.random() * pool.length);
  const picked = pool[idx];
  
  res.json({ 
    ok: true, 
    result: typeof picked === 'object' ? picked.text || picked : picked 
  });
});

// 群组抽签 - 模式一：一人白板，其他人同内容
app.post("/api/group-draw", (req, res) => {
  const { materials, members } = req.body || {};
  
  if (!Array.isArray(materials) || !materials.length) {
    return res.status(400).json({ ok: false, message: "请提供素材列表" });
  }
  if (!Array.isArray(members) || members.length < 2) {
    return res.status(400).json({ ok: false, message: "请提供至少2个成员" });
  }
  
  // 随机选择素材
  const materialIdx = Math.floor(Math.random() * materials.length);
  const material = materials[materialIdx];
  
  // 随机选择白板成员
  const blankIdx = Math.floor(Math.random() * members.length);
  const blankMember = members[blankIdx];
  
  // 构建每个成员的结果
  const results = members.map(name => ({
    name,
    isBlank: name === blankMember,
    result: name === blankMember ? "白板" : (typeof material === 'object' ? material.text || material : material)
  }));
  
  res.json({
    ok: true,
    round: {
      material: typeof material === 'object' ? material.text || material : material,
      blankMember,
      results,
      timestamp: new Date().toISOString()
    }
  });
});

// 获取服务器状态（不依赖数据库）
app.get("/api/status", (_req, res) => {
  res.json({ 
    ok: true, 
    server: "DrawLots Server",
    version: "1.0.0",
    time: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`DrawLots server running at http://localhost:${PORT}`);
  console.log(`Main page: http://localhost:${PORT}/`);
  console.log(`Group demo: http://localhost:${PORT}/group-demo.html`);
  console.log(`Auth demo: http://localhost:${PORT}/auth/`);
});


