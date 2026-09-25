// 一键回滚：从 qa/baseline/ 还原被修改的源文件，并做 SHA256 校验
// 用法: node rollback.mjs --verify | --restore [--force]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const QA = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(QA, "..", "..", "..");
const DIR = path.join(QA, "baseline");
const MAN = path.join(DIR, "MANIFEST.json");
const args = process.argv.slice(2);
const mode = args.includes("--restore") ? "restore" : args.includes("--verify") ? "verify" : null;
if (!mode) { console.log("用法: node rollback.mjs --verify | --restore"); process.exit(2); }
if (!fs.existsSync(MAN)) { console.error("找不到基线清单: " + MAN); process.exit(3); }

const man = JSON.parse(fs.readFileSync(MAN, "utf8"));
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").toUpperCase();
const rows = [];
for (const f of man.files) {
  const cur = path.join(ROOT, f.path), bak = path.join(ROOT, f.backup);
  const curH = fs.existsSync(cur) ? sha(cur) : "(缺失)";
  const bakH = fs.existsSync(bak) ? sha(bak) : "(缺失)";
  let action = "-";
  if (mode === "restore") {
    if (bakH !== f.sha256) action = "拒绝: 备份自身已损坏";
    else if (curH === f.sha256) action = "跳过: 已与基线一致";
    else { fs.copyFileSync(bak, cur); action = sha(cur) === f.sha256 ? "已还原并校验通过" : "还原后校验失败"; }
  }
  rows.push({ file: f.path, 基线SHA256: f.sha256.slice(0, 16), 备份SHA256: bakH.slice(0, 16), 当前SHA256: curH.slice(0, 16), 一致性: curH === f.sha256 ? "一致" : "已偏离", 动作: action });
}
console.log(`基线标识: ${man.baselineId}  |  git HEAD: ${man.git.head.slice(0, 8)}  |  模式: ${mode}`);
console.table(rows);
const drifted = rows.filter(r => r.一致性 === "已偏离").length;
console.log(mode === "verify" ? `\n偏离基线的文件数: ${drifted}/${rows.length}` : `\n回滚完成，仍偏离基线: ${rows.filter(r => r.动作 !== "已还原并校验通过" && r.动作 !== "跳过: 已与基线一致").length}`);
process.exit(0);
