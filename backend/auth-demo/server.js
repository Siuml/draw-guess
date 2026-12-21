import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";
import initSqlJs from "sql.js";
import { v4 as uuidv4 } from "uuid";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { setupWerewolfRoutes } from "./werewolf-routes.js";
import { setupAnimeRoutes } from "./anime-routes.js";


dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = Number(process.env.PORT || 5179);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ====== SQLite ======
const DB_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_PATH = path.join(DB_DIR, "game_data.db");
let db;

async function getDb() {
  if (db) return db;
  if (!existsSync(DB_DIR)) mkdirSync(DB_DIR, { recursive: true });
  const SQL = await initSqlJs();
  if (existsSync(DB_PATH)) {
    db = new SQL.Database(readFileSync(DB_PATH));
  } else {
    db = new SQL.Database();
  }
  db.run("PRAGMA journal_mode=WAL");
  db.run("PRAGMA foreign_keys=ON");
  initTables();
  return db;
}

function saveDb() {
  if (!db) return;
  writeFileSync(DB_PATH, Buffer.from(db.export()));
}

function dbAll(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function dbGet(sql, params = []) {
  const rows = dbAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function dbRun(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  stmt.step();
  stmt.free();
}

function initTables() {
  db.run("CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT DEFAULT '', host_name TEXT NOT NULL, column_index INTEGER DEFAULT 0, column_name TEXT DEFAULT '', admin_password TEXT DEFAULT '', reset_round_num INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))");
  db.run("CREATE TABLE IF NOT EXISTS materials (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES rooms(id), text TEXT NOT NULL, used INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))");
  db.run("CREATE TABLE IF NOT EXISTS members (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES rooms(id), name TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))");
  db.run("CREATE TABLE IF NOT EXISTS rounds (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES rooms(id), material_text TEXT NOT NULL, blank_member TEXT NOT NULL, results_json TEXT NOT NULL, round_num INTEGER NOT NULL, created_at TEXT DEFAULT (datetime('now')))");

  const roomCols = dbAll("PRAGMA table_info(rooms)").map(c => c.name);
  if (!roomCols.includes("reset_round_num")) db.run("ALTER TABLE rooms ADD COLUMN reset_round_num INTEGER DEFAULT 0");

  saveDb();
}

// ====== MySQL (auth) ======
let mysqlPool;
async function getMysqlPool() {
  if (mysqlPool) return mysqlPool;
  mysqlPool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "draw_lots",
    connectionLimit: 5,
    charset: "utf8mb4"
  });
  return mysqlPool;
}

// ====== Tools ======
function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// ====== Room APIs ======
app.post("/api/rooms", async (req, res) => {
  try {
    const { host_name, materials: materialList, column_index, column_name, room_name, admin_password } = req.body || {};
    if (!host_name || !host_name.trim()) return res.status(400).json({ ok: false, message: "请输入你的昵称" });
    if (!Array.isArray(materialList) || materialList.length === 0) return res.status(400).json({ ok: false, message: "请上传包含素材的 Excel 文件" });

    const db = await getDb();
    const roomId = uuidv4();
    let code = generateCode();
    while (dbGet("SELECT id FROM rooms WHERE code = ?", [code])) {
      code = generateCode();
    }

    const host = host_name.trim();
    dbRun("INSERT INTO rooms (id, code, name, host_name, column_index, column_name, admin_password) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [roomId, code, (room_name || "").trim(), host, column_index || 0, column_name || "", (admin_password || "").trim()]);

    for (const text of materialList) {
      const t = String(text || "").trim();
      if (t) dbRun("INSERT INTO materials (room_id, text) VALUES (?, ?)", [roomId, t]);
    }

    dbRun("INSERT INTO members (room_id, name) VALUES (?, ?)", [roomId, host]);
    saveDb();

    const room = dbGet("SELECT * FROM rooms WHERE id = ?", [roomId]);
    const memberCount = dbAll("SELECT COUNT(*) as cnt FROM members WHERE room_id = ?", [roomId]);
    const materialCount = dbAll("SELECT COUNT(*) as cnt FROM materials WHERE room_id = ?", [roomId]);

    res.json({
      ok: true,
      room,
      member_count: memberCount[0].cnt, material_count: materialList.length
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

app.get("/api/rooms/:code", async (req, res) => {
  try {
    const db = await getDb();
    const room = dbGet("SELECT * FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });

    const members = dbAll("SELECT name FROM members WHERE room_id = ? ORDER BY id", [room.id]);
    const materials = dbAll("SELECT id, text, used FROM materials WHERE room_id = ? ORDER BY id", [room.id]);
    const rounds = dbAll("SELECT round_num, material_text, blank_member, results_json, created_at FROM rounds WHERE room_id = ? ORDER BY round_num DESC", [room.id]);

    const { admin_password, ...safeRoom } = room;
    safeRoom.has_admin_password = !!(admin_password && admin_password !== "");

    const viewerName = String(req.query.name || "").trim();
    const suppliedAdmin = String(req.query.admin_password || req.get("x-admin-password") || "");
    const isAdmin = !!(admin_password && admin_password !== "" && suppliedAdmin === admin_password);

    const safeRounds = rounds.map(r => {
      const results = JSON.parse(r.results_json);
      if (isAdmin) return { ...r, results };
      const myResult = results.find(x => x.name === viewerName);
      return {
        round_num: r.round_num,
        created_at: r.created_at,
        results: myResult ? [myResult] : []
      };
    });

    res.json({
      ok: true,
      room: safeRoom,
      members: members.map(r => r.name),
      materials,
      total_materials: materials.length,
      available_materials: materials.filter(r => !r.used).length,
      rounds: safeRounds
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

app.post("/api/rooms/:code/join", async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name || !name.trim()) return res.status(400).json({ ok: false, message: "请输入你的昵称" });

    const db = await getDb();
    const room = dbGet("SELECT * FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });

    const memberName = name.trim();
    const existing = dbGet("SELECT id FROM members WHERE room_id = ? AND name = ?", [room.id, memberName]);
    if (existing) return res.status(409).json({ ok: false, message: "该昵称已被使用，请换一个" });

    dbRun("INSERT INTO members (room_id, name) VALUES (?, ?)", [room.id, memberName]);
    saveDb();

    const { admin_password: _pw, ...safeRoomJoin } = room;
    res.json({ ok: true, room: safeRoomJoin, member_name: memberName });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

app.post("/api/rooms/:code/draw", async (req, res) => {
  try {
    const db = await getDb();
    const room = dbGet("SELECT * FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });

    const { name } = req.body || {};
    if (!name || name.trim() !== room.host_name) return res.status(403).json({ ok: false, message: "仅房主可操作" });

    const availMaterials = dbAll("SELECT id, text FROM materials WHERE room_id = ? AND used = 0", [room.id]);
    if (!availMaterials.length) return res.status(400).json({ ok: false, message: "素材已用完，请重置后再抽" });

    const members = dbAll("SELECT name FROM members WHERE room_id = ? ORDER BY id", [room.id]);
    if (members.length < 2) return res.status(400).json({ ok: false, message: "至少需要 2 名成员才能抽签" });

    const mat = availMaterials[Math.floor(Math.random() * availMaterials.length)];
    const blank = members[Math.floor(Math.random() * members.length)];

    const results = members.map(m => ({
      name: m.name,
      is_blank: m.name === blank.name,
      result: m.name === blank.name ? "白板" : mat.text
    }));

    const cnt = dbAll("SELECT COUNT(*) as cnt FROM rounds WHERE room_id = ?", [room.id]);
    const nextRound = (cnt[0]?.cnt || 0) + 1;

    dbRun("INSERT INTO rounds (room_id, material_text, blank_member, results_json, round_num) VALUES (?, ?, ?, ?, ?)",
      [room.id, mat.text, blank.name, JSON.stringify(results), nextRound]);
    dbRun("UPDATE materials SET used = 1 WHERE id = ?", [mat.id]);
    saveDb();

    res.json({
      ok: true,
      round: { round_num: nextRound, material_text: mat.text, blank_member: blank.name, results, created_at: new Date().toISOString() }
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

app.post("/api/rooms/:code/reset", async (req, res) => {
  try {
    const db = await getDb();
    const room = dbGet("SELECT * FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });

    const { name } = req.body || {};
    if (!name || name.trim() !== room.host_name) return res.status(403).json({ ok: false, message: "仅房主可操作" });

    const cnt = dbAll("SELECT COUNT(*) as cnt FROM rounds WHERE room_id = ?", [room.id]);
    dbRun("UPDATE materials SET used = 0 WHERE room_id = ?", [room.id]);
    dbRun("UPDATE rooms SET reset_round_num = ? WHERE id = ?", [cnt[0]?.cnt || 0, room.id]);
    saveDb();

    res.json({ ok: true, message: "素材已重置" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

// ====== Leave Room ======
app.post("/api/rooms/:code/leave", async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name || !name.trim()) return res.status(400).json({ ok: false, message: "请输入你的昵称" });
    const db = await getDb();
    const room = dbGet("SELECT * FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
    const memberName = name.trim();
    const member = dbGet("SELECT id, name FROM members WHERE room_id = ? AND name = ?", [room.id, memberName]);
    if (!member) return res.status(404).json({ ok: false, message: "你不在这个房间" });
    dbRun("DELETE FROM members WHERE id = ?", [member.id]);
    const remaining = dbAll("SELECT name FROM members WHERE room_id = ? ORDER BY id", [room.id]);
    if (remaining.length === 0) {
      dbRun("DELETE FROM rooms WHERE id = ?", [room.id]);
      dbRun("DELETE FROM materials WHERE room_id = ?", [room.id]);
      dbRun("DELETE FROM rounds WHERE room_id = ?", [room.id]);
    } else if (memberName === room.host_name) {
      dbRun("UPDATE rooms SET host_name = ? WHERE id = ?", [remaining[0].name, room.id]);
    }
    saveDb();
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

// ====== Auth (MySQL) ======
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim()); }
function isValidUsername(u) { const n = String(u || "").trim(); return n.length >= 2 && n.length <= 50; }
function isValidPassword(p) { return String(p || "").length >= 6; }

app.get("/api/health", async (_req, res) => {
  try { const db = await getDb(); db.run("SELECT 1"); res.json({ ok: true, db: "sqlite_ok" }); }
  catch (e) { res.status(500).json({ ok: false }); }
});

app.post("/api/register", async (req, res) => {
  const { username, email, password, confirmPassword } = req.body || {};
  if (!isValidUsername(username)) return res.status(400).json({ ok: false, message: "用户名长度需 2-50 位" });
  if (!isValidEmail(email)) return res.status(400).json({ ok: false, message: "邮箱格式不正确" });
  if (!isValidPassword(password)) return res.status(400).json({ ok: false, message: "密码至少 6 位" });
  if (password !== confirmPassword) return res.status(400).json({ ok: false, message: "两次密码不一致" });

  try {
    const pool = await getMysqlPool();
    const [result] = await pool.execute(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
      [String(username).trim(), String(email).trim().toLowerCase(), await bcrypt.hash(String(password), 10)]
    );
    res.json({ ok: true, userId: result.insertId });
  } catch (e) {
    if (e?.code === "ER_DUP_ENTRY") return res.status(409).json({ ok: false, message: "用户名或邮箱已存在" });
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});

app.post("/api/login", async (req, res) => {
  const { identifier, password } = req.body || {};
  const idf = String(identifier || "").trim();
  if (!idf) return res.status(400).json({ ok: false, message: "请输入账号" });
  if (!isValidPassword(password)) return res.status(400).json({ ok: false, message: "密码至少 6 位" });

  try {
    const pool = await getMysqlPool();
    const [rows] = await pool.execute(
      "SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1",
      [idf, idf.toLowerCase()]
    );
    const user = rows?.[0];
    if (!user || !(await bcrypt.compare(String(password), user.password_hash)))
      return res.status(401).json({ ok: false, message: "账号或密码错误" });
    res.json({ ok: true, user: { id: user.id, username: user.username, email: user.email } });
  } catch (e) {
    res.status(500).json({ ok: false, message: "服务器错误" });
  }
});


// ====== Admin Login ======
app.post("/api/rooms/:code/admin-login", async (req, res) => {
  try {
    const db = await getDb();
    const room = dbGet("SELECT admin_password FROM rooms WHERE code = ?", [req.params.code]);
    if (!room) return res.status(404).json({ ok: false, message: "Room not found" });
    const { password } = req.body || {};
    if (room.admin_password && room.admin_password !== "" && room.admin_password === password) {
      return res.json({ ok: true, is_admin: true });
    }
    return res.status(403).json({ ok: false, is_admin: false, message: "Wrong admin password" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// ====== Static ======

setupAnimeRoutes(app);
setupWerewolfRoutes(app, { getDb, saveDb, dbAll, dbGet, dbRun, generateCode });

const webDir = path.join(__dirname, "..", "..", "web");
app.use("/", express.static(webDir));
app.use("/auth", express.static(path.join(__dirname, "static")));

app.listen(PORT, () => {
  console.log("DrawLots Cloud running at http://localhost:" + PORT);
});




