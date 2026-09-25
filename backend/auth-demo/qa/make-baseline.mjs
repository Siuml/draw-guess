// 建立文件级还原点（只新增 qa/baseline/ 下的副本，绝不修改源文件本身）
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const QA = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(QA, "..", "..", "..");          // G:\邹熙\darw
const DIR = path.join(QA, "baseline");
const ID = "WW-BASELINE-20260925-50bd4c0";

const TARGETS = [
  "backend/auth-demo/werewolf-routes.js",
  "web/werewolf.js",
  "web/werewolf.html",
];

const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").toUpperCase();
const sh = (cmd) => { try { return execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { return "(n/a)"; } };

fs.mkdirSync(DIR, { recursive: true });
const files = [];
for (const rel of TARGETS) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { files.push({ path: rel, error: "MISSING" }); continue; }
  const h = sha(src);
  const dst = path.join(DIR, path.basename(rel) + "." + h.slice(0, 12) + ".orig");
  fs.copyFileSync(src, dst);
  const tracked = (() => { try { execSync(`git ls-files --error-unmatch "${rel}"`, { cwd: ROOT, stdio: "ignore" }); return true; } catch (e) { return false; } })();
  files.push({ path: rel, sha256: h, bytes: fs.statSync(src).size, backup: path.relative(ROOT, dst), gitTracked: tracked });
}

const manifest = {
  baselineId: ID,
  createdAt: new Date().toISOString(),
  git: { branch: sh("git rev-parse --abbrev-ref HEAD"), head: sh("git rev-parse HEAD"), tags: sh("git tag --list"), worktreeClean: sh("git status --porcelain") === "" },
  note: "目标文件在 git 中为 UNTRACKED，git 标签/检出无法还原它们，故以本目录文件副本作为权威还原点",
  files,
};
fs.writeFileSync(path.join(DIR, "MANIFEST.json"), JSON.stringify(manifest, null, 2), "utf8");
console.log(JSON.stringify(manifest, null, 2));
