// 真实服务器端到端冒烟 (读取磁盘 DB 快照获取身份，仅只读)
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import initSqlJs from "sql.js";
import { fileURLToPath } from "node:url";

const PORT = 5211, BASE = `http://127.0.0.1:${PORT}`;
const CWD = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DBP = path.join(CWD, "data", "game_data.db");

const SQL = await initSqlJs();
const readDb = () => new SQL.Database(fs.readFileSync(DBP));
function q(sql, params = []) { const d = readDb(); const st = d.prepare(sql); if (params.length) st.bind(params); const out = []; while (st.step()) out.push(st.getAsObject()); st.free(); d.close(); return out; }

const outFd = fs.openSync(path.join(CWD, "qa", "real-server.out.log"), "w");
const errFd = fs.openSync(path.join(CWD, "qa", "real-server.err.log"), "w");
const child = spawn(process.execPath, ["server.js"], { cwd: CWD, env: { ...process.env, PORT: String(PORT) }, stdio: ["ignore", outFd, errFd] });
const steps = []; const step = (name, detail) => steps.push({ name, ...detail });
const J = async (m, p, b) => { const r = await fetch(BASE + p, { method: m, headers: b ? { "content-type": "application/json" } : undefined, body: b ? JSON.stringify(b) : undefined }); let d = null; try { d = await r.json(); } catch (e) {} return { status: r.status, data: d }; };
const aliveOf = (players) => players.filter(p => p.alive).map(p => p.name);
// 真实客户端仅在 remaining<=0 时调用 advance (web/werewolf.js:124,270);
// DEF-21 时间守卫生效后, 冒烟脚本必须按此建模, 否则请求会被正确地拒绝。
async function waitExpire(code, maxMs = 75000) { const t0 = Date.now(); while (Date.now() - t0 < maxMs) { const r = await J("GET", `/api/werewolf/rooms/${code}`); const rem = r.data?.room?.phase_remaining; if (rem !== undefined && rem <= 0) return { waitedMs: Date.now() - t0 }; await new Promise(rr => setTimeout(rr, 1000)); } return { waitedMs: Date.now() - t0, timeout: true }; }

async function waitUp(ms = 30000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const r = await fetch(BASE + "/api/werewolf/rooms/NOPE"); if (r.status) return true; } catch (e) {} await new Promise(r => setTimeout(r, 400)); } return false; }

step("服务启动", { up: await waitUp() });
for (const p of ["/werewolf.html", "/werewolf.js", "/werewolf.css"]) { const r = await fetch(BASE + p); const t = await r.text(); step(`静态资源 ${p}`, { status: r.status, bytes: t.length }); }

const names = ["房主", "小明", "小红", "小刚", "小美"];
const cr = await J("POST", "/api/werewolf/rooms", { host_name: names[0], wolf_count: 1, civilian_count: 2, angel_count: 1, blank_count: 1, room_name: "真实冒烟局" });
const code = cr.data.room.code, roomId = cr.data.room.id;
for (const n of names.slice(1)) await J("POST", `/api/werewolf/rooms/${code}/join`, { name: n });
step("开局", await J("POST", `/api/werewolf/rooms/${code}/start`, { name: names[0] }));

const roles = Object.fromEntries(q("SELECT name, role FROM ww_players WHERE room_id=?", [roomId]).map(r => [r.name, r.role]));
const angel = names.find(n => roles[n] === "angel"), blank = names.find(n => roles[n] === "blank"), wolf = names.find(n => roles[n] === "wolf");
const seen = {};
for (const n of names) seen[n] = (await J("GET", `/api/werewolf/rooms/${code}/me?name=${encodeURIComponent(n)}`)).data.me.role;
step("身份分配 (me 接口仅天使可见)", { 实际: roles, me接口: seen });

step("设词", await J("POST", `/api/werewolf/rooms/${code}/set-words`, { name: angel, wolf_word: "苹果", civilian_word: "香蕉", civilian_hint: "黄色水果", blank_hint: "水果" }));
step("结束讨论", await J("POST", `/api/werewolf/rooms/${code}/end-discussion`, { name: names[0] }));
let players = (await J("GET", `/api/werewolf/rooms/${code}`)).data.players;
for (const n of aliveOf(players)) await J("POST", `/api/werewolf/rooms/${code}/vote`, { name: n, target: wolf });
step("等待投票计时到期", await waitExpire(code));
await J("POST", `/api/werewolf/rooms/${code}/advance-phase`);
let room = (await J("GET", `/api/werewolf/rooms/${code}`)).data.room;
step("投票结算", { phase: room.phase, winner: room.winner, expected: "endgame" });
step("终局天使杀白板", await J("POST", `/api/werewolf/rooms/${code}/kill`, { name: angel, target: blank }));
step("等待终局计时到期", await waitExpire(code));
await J("POST", `/api/werewolf/rooms/${code}/advance-phase`);
room = (await J("GET", `/api/werewolf/rooms/${code}`)).data.room;
step("触发白板猜词", { phase: room.phase, pending: room.pending_blank_name, expected: "blank_guess" });
step("白板猜对", await J("POST", `/api/werewolf/rooms/${code}/guess`, { name: blank, guess_wolf: "苹果", guess_civilian: "香蕉" }));
room = (await J("GET", `/api/werewolf/rooms/${code}`)).data.room;
step("终局结果", { phase: room.phase, winner: room.winner, expected: "blank" });
const fme = (await J("GET", `/api/werewolf/rooms/${code}/me?name=${encodeURIComponent(wolf)}`)).data.me;
step("结束后公开身份", { allRoles: fme.all_roles?.length });
step("服务仍可响应", { status: (await J("GET", `/api/werewolf/rooms/${code}`)).status });
child.kill(); await new Promise(r => setTimeout(r, 800));
step("stderr 未捕获异常", { bytes: fs.statSync(path.join(CWD, "qa", "real-server.err.log")).size });
console.log(JSON.stringify({ steps, stdout: fs.readFileSync(path.join(CWD, "qa", "real-server.out.log"), "utf8").trim() }, null, 1));
process.exit(0);
