// 精确补丁器：严格锚点校验 + 保持 LF/无BOM + 输出精确改动行区间
// 用法: node apply-fixes.mjs --group 1|2|3|4 [--check] [--apply]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const QA = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(QA, "..", "..", "..");
const WW = "backend/auth-demo/werewolf-routes.js";

const GROUPS = {
  1: { title: "组1 猜词入口统一前置校验 (DEF-01/02/06)", ops: [
    { kind: "insertAfter", occ: 1,
      anchor: 'if (!player || player.role !== "blank") return res.status(403).json({ ok: false, message: "仅白板可猜词" });',
      lines: [
        '      if (!player.alive) return res.status(403).json({ ok: false, message: "已死亡无法猜词" });',
        '      const GUESS_PHASES = ["discussion", "voting", "voting2", "endgame", "blank_guess"];',
        '      if (!GUESS_PHASES.includes(room.phase)) return res.status(403).json({ ok: false, message: "当前阶段无法猜词" });',
      ] },
  ]},
  2: { title: "组2 第2轮票池隔离 2A (DEF-04)", ops: [
    { kind: "insertBefore", occ: 1,
      anchor: 'dbRun("UPDATE ww_rooms SET phase=\'voting2\',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);',
      lines: ['      dbRun("DELETE FROM ww_votes WHERE room_id=? AND round_num=?", [room.id, room.round_num]);'] },
    { kind: "insertBefore", occ: 2,
      anchor: 'dbRun("UPDATE ww_rooms SET phase=\'voting2\',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);',
      lines: ['      dbRun("DELETE FROM ww_votes WHERE room_id=? AND round_num=?", [room.id, room.round_num]);'] },
  ]},
  3: { title: "组3A advance-phase 幂等 (DEF-05)", ops: [
    { kind: "insertAfter", occ: 1,
      anchor: "  let tablesReady = false;",
      lines: ["  const consumedPhaseKeys = new Map();"] },
    { kind: "insertAfter", occ: 1,
      anchor: 'if (["finished", "waiting", "setup"].includes(room.phase)) return res.status(400).json({ ok: false, message: "当前阶段无法推进" });',
      lines: [
        '      const phaseKey = (room.phase || "") + "|" + (room.phase_started_at || "");',
        "      const consumed = consumedPhaseKeys.get(room.id) || [];",
        '      if (consumed.includes(phaseKey)) return res.status(409).json({ ok: false, message: "该阶段已推进" });',
        "      consumed.push(phaseKey);",
        "      if (consumed.length > 8) consumed.shift();",
        "      consumedPhaseKeys.set(room.id, consumed);",
      ] },
  ]},
  4: { title: "组4 白板死亡显示身份 + 死者可见全场身份 (DEF-07/08)", ops: [
    { kind: "replace", occ: 1,
      anchor: 'if (!p.alive && p.role === "wolf") sp.role = p.role;',
      lines: ['if (!p.alive && (p.role === "wolf" || p.role === "blank")) sp.role = p.role;'] },
    { kind: "replace", occ: 1,
      anchor: 'name: p.name, role: p.role === "wolf" ? p.role : "???"',
      lines: ['name: p.name, role: (p.role === "wolf" || p.role === "blank") ? p.role : "???"'] },
    { kind: "replace", occ: 1,
      anchor: 'if (phase === "finished") {',
      lines: ['if (phase === "finished" || !player.alive) {'] },
  ]},
};

const args = process.argv.slice(2);
const gi = args.indexOf("--group");
const G = gi >= 0 ? Number(args[gi + 1]) : null;
const DO = args.includes("--apply") && !args.includes("--check");
const spec = GROUPS[G];
if (!spec) { console.error("请指定 --group 1|2|3|4"); process.exit(2); }

const abs = path.join(ROOT, WW);
let text = fs.readFileSync(abs, "utf8");
if (text.includes("\r")) { console.error("拒绝执行: 目标文件含 CRLF"); process.exit(3); }
const before = text.split("\n");
const report = [];

for (const op of spec.ops) {
  const idxs = [];
  let from = 0;
  while (true) { const i = text.indexOf(op.anchor, from); if (i < 0) break; idxs.push(i); from = i + 1; }
  if (idxs.length < op.occ) { console.error(`锚点未找到(需第${op.occ}个, 实得${idxs.length}): ${op.anchor}`); process.exit(4); }
  const pos = idxs[op.occ - 1];
  const lineNo = text.slice(0, pos).split("\n").length;
  if (op.kind === "insertAfter") {
    const eol = text.indexOf("\n", pos);
    const ins = "\n" + op.lines.join("\n");
    text = text.slice(0, eol) + ins + text.slice(eol);
    report.push({ op: op.kind, atLine: lineNo, insertedLines: op.lines.length });
  } else if (op.kind === "insertBefore") {
    const bol = text.lastIndexOf("\n", pos) + 1;
    text = text.slice(0, bol) + op.lines.join("\n") + "\n" + text.slice(bol);
    report.push({ op: op.kind, atLine: lineNo, insertedLines: op.lines.length });
  } else {
    if (idxs.length !== op.occ) { console.error(`replace 锚点不唯一(${idxs.length}): ${op.anchor}`); process.exit(5); }
    text = text.slice(0, pos) + op.lines[0] + text.slice(pos + op.anchor.length);
    report.push({ op: op.kind, atLine: lineNo, insertedLines: 0 });
  }
}
const after = text.split("\n");
if (DO) fs.writeFileSync(abs, text, "utf8");
console.log(JSON.stringify({ group: G, title: spec.title, applied: DO, beforeLines: before.length, afterLines: after.length, delta: after.length - before.length, ops: report }, null, 1));
