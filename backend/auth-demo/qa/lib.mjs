// QA harness: in-process server + real werewolf-routes module, with DB introspection.
import express from "express";
import cors from "cors";
import initSqlJs from "sql.js";
import { setupWerewolfRoutes } from "../werewolf-routes.js";

const SQL = await initSqlJs();
const db = new SQL.Database();

export function dbAll(sql, params = []) { const st = db.prepare(sql); if (params.length) st.bind(params); const rows = []; while (st.step()) rows.push(st.getAsObject()); st.free(); return rows; }
export function dbGet(sql, params = []) { const r = dbAll(sql, params); return r.length ? r[0] : null; }
export function dbRun(sql, params = []) { const st = db.prepare(sql); if (params.length) st.bind(params); st.step(); st.free(); }
let codeSeq = 0;
const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
setupWerewolfRoutes(app, { getDb: async () => db, saveDb() {}, dbAll, dbGet, dbRun, generateCode: () => "R" + String(++codeSeq).padStart(5, "0") });
const server = app.listen(5290, "127.0.0.1");
await new Promise(r => server.once("listening", r));
export const BASE = "http://127.0.0.1:5290";

export async function api(method, p, body) {
  const res = await fetch(BASE + p, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  let data = null; try { data = await res.json(); } catch (e) {}
  return { status: res.status, data };
}
export const GET = (p) => api("GET", p);
export const POST = (p, b) => api("POST", p, b);

export const RESULTS = [];
export function rec(scenario, step, expected, actual, ok, evidence) {
  RESULTS.push({ scenario, step, expected, actual, pass: !!ok, evidence: evidence ?? null });
}

export const roomOf = (code) => dbGet("SELECT * FROM ww_rooms WHERE code=?", [code]);
export const phaseOf = (code) => (roomOf(code) || {}).phase;
export const playersOf = (code) => { const r = roomOf(code); return dbAll("SELECT * FROM ww_players WHERE room_id=? ORDER BY id", [r.id]); };
export const aliveOf = (code) => playersOf(code).filter(p => p.alive).map(p => p.name);
export const votesOf = (code) => { const r = roomOf(code); return dbAll("SELECT round_num,voter,target FROM ww_votes WHERE room_id=? ORDER BY id", [r.id]); };
export const expireNow = (code) => { const r = roomOf(code); if (r) dbRun("UPDATE ww_rooms SET phase_started_at=? WHERE id=?", [new Date(Date.now() - (r.phase_duration || 0) - 2000).toISOString(), r.id]); };
export const rawAdvance = (code) => POST(`/api/werewolf/rooms/${code}/advance-phase`);
export const advance = async (code) => { expireNow(code); return rawAdvance(code); };
export const meOf = (code, name) => GET(`/api/werewolf/rooms/${code}/me?name=${encodeURIComponent(name)}`);
export const pubOf = (code) => GET(`/api/werewolf/rooms/${code}`);

export const DEFAULT_WORDS = { wolf_word: "苹果", civilian_word: "香蕉", blank_hint: "水果" };

export async function createRoom(cfg, host, roomName = "QA") {
  const r = await POST("/api/werewolf/rooms", { host_name: host, wolf_count: cfg.wolf, civilian_count: cfg.civ, angel_count: cfg.angel, blank_count: cfg.blank, room_name: roomName });
  return r;
}

/** create -> join all -> start -> set words (only when angel_count > 0). Returns handle. */
export async function openGame(cfg, names, words = DEFAULT_WORDS) {
  const host = names[0];
  const cr = await createRoom(cfg, host);
  if (!cr.data?.ok) throw new Error("create failed: " + JSON.stringify(cr));
  const code = cr.data.room.code;
  for (const n of names.slice(1)) await POST(`/api/werewolf/rooms/${code}/join`, { name: n });
  const started = await POST(`/api/werewolf/rooms/${code}/start`, { name: host });
  const ps = playersOf(code);
  const roles = Object.fromEntries(ps.map(p => [p.name, p.role]));
  const byRole = (r) => ps.filter(p => p.role === r).map(p => p.name);
  let sw = null;
  if (cfg.angel > 0) {
    const setter = byRole("angel")[0] || host;
    sw = await POST(`/api/werewolf/rooms/${code}/set-words`, { name: setter, ...words });
  }
  return { code, host, names, roles, byRole, setWordsRes: sw, startedRes: started, cfg, words };
}

export const endDiscussion = (code, name) => POST(`/api/werewolf/rooms/${code}/end-discussion`, { name });
export const vote = (code, name, target) => POST(`/api/werewolf/rooms/${code}/vote`, { name, target });
export const kill = (code, name, target) => POST(`/api/werewolf/rooms/${code}/kill`, { name, target });
export const guess = (code, name, w, c) => POST(`/api/werewolf/rooms/${code}/guess`, { name, guess_wolf: w, guess_civilian: c });

export function finish() { server.close(); }
export function dump(results = RESULTS) {
  const pass = results.filter(r => r.pass).length;
  return { total: results.length, pass, fail: results.length - pass, results };
}
