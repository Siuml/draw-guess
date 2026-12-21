import express from 'express';
import cors from 'cors';
import initSqlJs from 'sql.js';
import { setupWerewolfRoutes } from './werewolf-routes.js';

const SQL = await initSqlJs();
const db = new SQL.Database();
function dbAll(sql, params = []) { const stmt = db.prepare(sql); if (params.length) stmt.bind(params); const rows = []; while (stmt.step()) rows.push(stmt.getAsObject()); stmt.free(); return rows; }
function dbGet(sql, params = []) { const rows = dbAll(sql, params); return rows.length ? rows[0] : null; }
function dbRun(sql, params = []) { const stmt = db.prepare(sql); if (params.length) stmt.bind(params); stmt.step(); stmt.free(); }
function saveDb() {}
function generateCode() { const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c=''; for(let i=0;i<6;i++) c+=chars[Math.floor(Math.random()*chars.length)]; return c; }

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
setupWerewolfRoutes(app, { getDb: async()=>db, saveDb, dbAll, dbGet, dbRun, generateCode });
const server = app.listen(5193, '127.0.0.1');
await new Promise(r => setTimeout(r, 100));
const base = 'http://127.0.0.1:5193';
async function j(method, path, body) {
  const res = await fetch(base + path, { method, headers: body ? {'content-type':'application/json'} : undefined, body: body ? JSON.stringify(body) : undefined });
  let data = null; try { data = await res.json(); } catch(e) {}
  return { status: res.status, data };
}
async function setupGame(host, others, cfg) {
  const cr = await j('POST','/api/werewolf/rooms',{host_name:host, wolf_count:cfg.wolf, civilian_count:cfg.civilian, angel_count:cfg.angel, blank_count:cfg.blank, room_name:cfg.room});
  const code = cr.data.room.code;
  const names = [host, ...others];
  for (const p of others) await j('POST','/api/werewolf/rooms/'+code+'/join',{name:p});
  await j('POST','/api/werewolf/rooms/'+code+'/start',{name:host});
  const room = dbGet('SELECT * FROM ww_rooms WHERE code = ?',[code]);
  const rows = dbAll('SELECT * FROM ww_players WHERE room_id = ? ORDER BY id',[room.id]);
  const roles = Object.fromEntries(rows.map(p=>[p.name,p.role]));
  const angel = rows.find(p=>p.role==='angel')?.name;
  const setter = cfg.angel > 0 ? angel : host;
  await j('POST','/api/werewolf/rooms/'+code+'/set-words',{name:setter,wolf_word:'苹果',civilian_word:'香蕉',civilian_hint:'黄色水果',blank_hint:'水果'});
  return { code, names, roles, angel };
}
function roomNow(code){ return dbGet('SELECT * FROM ww_rooms WHERE code = ?',[code]); }
const results = [];
function check(name, cond, detail) { results.push({ name, pass: !!cond, detail }); }

const g = await setupGame('房主',['小明','小红','小刚','小美'],{wolf:1,civilian:2,angel:1,blank:1,room:'SPK'});
const pub = (await j('GET','/api/werewolf/rooms/'+g.code)).data;
const order = pub.room.speak_order;
const blank = g.names.find(n=>g.roles[n]==='blank');
check('S speak_order has all players', order.length === 5 && g.names.every(n=>order.includes(n)), order);
check('S blank is not first', order[0] !== blank, {order, blank});
check('S current_speaker is first', pub.room.current_speaker === order[0], {current:pub.room.current_speaker, first:order[0]});

// Non-current player cannot advance
const nonCurrent = g.names.find(n=>n !== pub.room.current_speaker);
const badNext = await j('POST','/api/werewolf/rooms/'+g.code+'/next-speaker',{name:nonCurrent});
check('S non-current rejected', badNext.status === 403, badNext.data);

// Current player can advance to next in fixed order
const first = pub.room.current_speaker;
const next1 = await j('POST','/api/werewolf/rooms/'+g.code+'/next-speaker',{name:first});
check('S current advances to next in order', next1.status === 200 && next1.data.current_speaker === order[1], {order, next:next1.data});

// Wrap through all speakers and back to first, checking order is cyclic
let cur = next1.data.current_speaker;
const visited = [cur];
for (let i=0;i<order.length;i++) {
  const res = await j('POST','/api/werewolf/rooms/'+g.code+'/next-speaker',{name:cur});
  cur = res.data.current_speaker;
  visited.push(cur);
}
check('S wraps cyclically through order', visited.includes(order[0]) && visited[visited.length-1] === order[1], {order, visited});
const r = roomNow(g.code);
check('S speak_round increments after wrap', (r.speak_round||0) >= 2, {speak_round:r.speak_round});

console.log(JSON.stringify(results, null, 2));
server.close();
await new Promise(r => setTimeout(r, 50));
