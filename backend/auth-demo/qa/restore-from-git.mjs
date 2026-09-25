// L2 逐字节 git 还原路径：直接取 raw blob（不经 core.autocrlf smudge 过滤）
// 用法: node restore-from-git.mjs --ref <tag> [--restore]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const QA = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(QA, "..", "..", "..");
const args = process.argv.slice(2);
const ri = args.indexOf("--ref");
const REF = ri >= 0 ? args[ri + 1] : "ww-baseline-20260925-50bd4c0";
const MODE = args.includes("--restore") ? "restore" : "check";
const TARGETS = ["backend/auth-demo/werewolf-routes.js", "web/werewolf.js", "web/werewolf.html"];
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex").toUpperCase();
const rows = [];
for (const rel of TARGETS) {
  const blob = execFileSync("git", ["cat-file", "blob", `${REF}:${rel}`], { cwd: ROOT, maxBuffer: 1 << 26 });
  const abs = path.join(ROOT, rel);
  const cur = fs.existsSync(abs) ? fs.readFileSync(abs) : null;
  const same = cur ? sha(cur) === sha(blob) : false;
  let action = "-";
  if (MODE === "restore") { fs.writeFileSync(abs, blob); action = sha(fs.readFileSync(abs)) === sha(blob) ? "已还原并校验通过" : "还原后校验失败"; }
  rows.push({ file: rel, 字节: blob.length, gitBlobSHA256: sha(blob).slice(0, 16), 当前SHA256: cur ? sha(cur).slice(0, 16) : "(缺失)", 一致性: same ? "一致" : "已偏离", 动作: action });
}
console.log(`git ref: ${REF}   模式: ${MODE}   (raw blob 路径, 不受 core.autocrlf 影响)`);
console.table(rows);
process.exit(0);
