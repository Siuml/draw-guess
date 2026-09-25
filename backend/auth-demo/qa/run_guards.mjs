// GUARD-01 (DEF-08 前端守卫): 出局者可见全场身份 / 活人绝对不可见 all_roles
// 方法: 最小 DOM 存根 + node:vm 执行【真实】 web/werewolf.js (等价 jsdom 的最小实现, 零依赖)
// 用法: node backend/auth-demo/qa/run_guards.mjs            # 断言当前实现
//       node backend/auth-demo/qa/run_guards.mjs --before   # 同场景跑基线副本, 输出修复前证据
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { rec, dump, finish } from "./lib.mjs";

const QA = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(QA, "..", "..", "..");
const FRONTEND = path.join(ROOT, "web", "werewolf.js");
const BASELINE = path.join(QA, "baseline", "werewolf.js.52B45DB93372.orig");
const SC = "GUARD";
const QQQ = "???";
const L = { wolf: "\uD83D\uDC3A\u72FC\u4EBA", civilian: "\uD83D\uDC64\u5E73\u6C11", angel: "\uD83D\uDC7C\u5929\u4F7F", blank: "\uD83D\uDCCB\u767D\u677F" };

// ---------- minimal DOM stub ----------
function makeDom() {
  const nodes = new Map();
  const mk = (id) => {
    const n = { id, style: {}, className: "", textContent: "", value: "", disabled: false, dataset: {},
      children: [], onclick: null, onkeydown: null, oninput: null,
      appendChild(c) { n.children.push(c); return c; }, remove() {}, focus() {} };
    let html = "";
    Object.defineProperty(n, "innerHTML", { get: () => html, set: (v) => { html = String(v); n.children = []; } });
    return n;
  };
  const get = (id) => { if (!nodes.has(id)) nodes.set(id, mk(id)); return nodes.get(id); };
  return { nodes, get, document: { getElementById: get, createElement: (t) => mk("el:" + t), querySelectorAll: () => [], body: mk("body") } };
}

function loadFrontend(srcPath) {
  const dom = makeDom();
  const ctx = {
    document: dom.document, console,
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    setTimeout: () => 0, setInterval: () => 0, clearTimeout: () => {}, clearInterval: () => {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(srcPath, "utf8"), ctx, { filename: srcPath });
  return { ctx, dom };
}

// ---------- shared fixtures ----------
const NAMES = ["P1", "P2", "P3", "P4", "P5"];
const ALL = [ { name: "P1", role: "civilian" }, { name: "P2", role: "wolf" }, { name: "P3", role: "angel" }, { name: "P4", role: "civilian" }, { name: "P5", role: "blank" } ];
const players = () => ([
  { name: "P1", alive: true, is_host: true, role: QQQ },
  { name: "P2", alive: false, is_host: false, role: "wolf" },
  { name: "P3", alive: true, is_host: false, role: QQQ },
  { name: "P4", alive: false, is_host: false, role: QQQ },
  { name: "P5", alive: true, is_host: false, role: QQQ },
]);
const room = (phase) => ({ name: "QA", code: "R00001", phase, round_num: 1, phase_remaining: 120, phase_duration: 180000, speak_order: [], current_speaker: null, winner: "civilian" });

function run(src, phase, me) {
  const h = loadFrontend(src);
  h.ctx.__room = room(phase); h.ctx.__players = players(); h.ctx.__me = me;   // S.myName 由 enterRoom() 设置, 这里按真实客户端语义注入
  vm.runInContext("S.myName = __me.name; S.isHost = false; renderGame(__room, __players, __me);", h.ctx);
  const g = (id) => h.dom.get(id);
  return {
    deadCard: g("ww-dead-view-card").style.display,
    deadRoles: g("ww-dead-roles").innerHTML,
    resultCard: g("ww-result-card").style.display,
    allRoles: g("ww-all-roles").innerHTML,
    resultText: g("ww-result-text").textContent,
    listRoles: g("ww-player-list").children.map((li) => ((li.children || [])[1] || {}).textContent),
  };
}

const deadMe = { name: "P2", alive: false, role: null, role_visible: false, word: null, can_guess: false, can_night_act: false, is_word_setter: false, dead_players: [], all_roles: ALL };
const aliveMe = { name: "P1", alive: true, role: "wolf", role_visible: true, word: "APPLE", can_guess: false, can_night_act: false, is_word_setter: false, dead_players: [{ name: "P2", role: "wolf" }, { name: "P4", role: QQQ }], all_roles: null };
const aliveLeakMe = { ...aliveMe, all_roles: ALL };    // 模拟服务端回归: 活人也拿到 all_roles
const finMe = { ...aliveMe, all_roles: ALL };          // 终局: 服务端对所有人下发 all_roles
const hidden = (v) => v === "none" || v === undefined;  // 节点不存在 = 不可见
const cardOf = (v) => (v === undefined ? "<无此节点>" : JSON.stringify(v));

const before = process.argv.includes("--before");
const src = before ? BASELINE : FRONTEND;
const label = before ? "BASELINE(" + path.basename(BASELINE) + ")" : "CURRENT(web/werewolf.js)";

const dead = run(src, "discussion", deadMe);
const alive = run(src, "discussion", aliveMe);
const leak = run(src, "discussion", aliveLeakMe);
const fin = run(src, "finished", finMe);

// ---- A: 死者(中途出局) 必须看到全场身份 ----
const A_hasAll = NAMES.every((n) => dead.deadRoles.includes(n)) && [L.wolf, L.civilian, L.angel, L.blank].every((t) => dead.deadRoles.includes(t));
const A = { card: dead.deadCard, visible: A_hasAll, masked: dead.deadRoles.includes(QQQ), resultCard: dead.resultCard };
const A_ok = dead.deadCard === "block" && A_hasAll && !A.masked && dead.resultCard === "none";

// ---- B: 活人(中途) 绝对不能看到 all_roles ----
const B1_ok = hidden(alive.deadCard) && alive.deadRoles === "" && alive.allRoles === "";
const B2_ok = hidden(leak.deadCard) && leak.deadRoles === "" && leak.allRoles === "";
const B_leakRows = alive.listRoles.filter((t) => t !== QQQ);
// 活人侧允许非 "???" 的只有: 自己的身份 + 服务端公开揭示的【已死狼人/白板】; 出现 angel/blank 即视为 all_roles 泄漏
const B_rowsOk = JSON.stringify(B_leakRows) === JSON.stringify([L.wolf, L.wolf]) && !alive.listRoles.includes(L.angel) && !alive.listRoles.includes(L.blank);
const B_ok = B1_ok && B2_ok && B_rowsOk;

// ---- C: 终局(既有行为) 不回归 ----
const C_ok = fin.resultCard === "block" && NAMES.every((n) => fin.allRoles.includes(n)) && [L.wolf, L.civilian, L.angel, L.blank].every((t) => fin.allRoles.includes(t)) && hidden(fin.deadCard);

// ---- 静态护栏 ----
const srcText = fs.readFileSync(FRONTEND, "utf8");
const S_ok = /renderRoleRows\("ww-dead-roles", showDeadView \? me\.all_roles : null, roleNames\)/.test(srcText)
  && /renderRoleRows\("ww-all-roles", me\?\.all_roles \|\| null, roleNames\)/.test(srcText)
  && !/renderRoleRows\([^)]*players/.test(srcText)
  && /"5":\{wolf:1,civilian:2,angel:1,blank:1\}/.test(srcText);   // A3(run_a.mjs:23-26) 依赖行未被破坏

if (before) {
  console.log("[GUARD-01] 修复前证据 " + label);
  console.log("  A 死者视图 : deadCard=" + cardOf(dead.deadCard) + " deadRoles=" + JSON.stringify(dead.deadRoles.slice(0, 40)) + " -> " + (A_ok ? "PASS" : "FAIL <<<缺陷(死者看不到身份)"));
  console.log("  B 活人视图 : deadCard=" + cardOf(alive.deadCard) + " deadRoles=" + JSON.stringify(alive.deadRoles) + " allRoles=" + JSON.stringify(alive.allRoles) + " listRoles=" + JSON.stringify(alive.listRoles) + " -> " + (B_ok ? "PASS" : "FAIL"));
  console.log("  B2 活人+all_roles(服务端回归模拟): deadRoles=" + JSON.stringify(leak.deadRoles) + " allRoles=" + JSON.stringify(leak.allRoles) + " -> " + (B2_ok ? "PASS" : "FAIL"));
  console.log("  C 终局视图 : resultCard=" + cardOf(fin.resultCard) + " allRolesLen=" + fin.allRoles.length + " -> " + (C_ok ? "PASS" : "FAIL"));
  console.log("  S 静态护栏 : " + (S_ok ? "PASS" : "FAIL"));
  process.exit(0);
}

rec(SC, "GUARD-01 [DEF-08] 出局者可见全场身份 + 活人绝对不可见 all_roles (A/B/B2/C/S 五向)",
  { A_deadSeesAll: true, B_aliveHidden: true, B2_regressionProof: true, C_finishedNoRegression: true, S_staticGuard: true },
  { A, B1: { card: alive.deadCard, deadRoles: alive.deadRoles, allRoles: alive.allRoles, listRoles: alive.listRoles }, B2: { card: leak.deadCard, deadRoles: leak.deadRoles, allRoles: leak.allRoles }, C: { card: fin.resultCard, allRolesLen: fin.allRoles.length }, S: S_ok },
  A_ok && B_ok && C_ok && S_ok,
  "真实 web/werewolf.js 在最小 DOM 存根中执行; 判定字段 me.alive(/me, werewolf-routes.js:109); 数据源 me.all_roles(werewolf-routes.js:127-128)");

console.log(JSON.stringify(dump(), null, 1));
finish();
process.exit(0);