// 从 Bangumi API v0 同步热门动画与角色数据集
// 默认优先使用第三方镜像源，同时保留官方源作为自动回退；也支持通过环境变量自定义
// 用法：
//   node sync-bangumi.js
//   BANGUMI_API_BASE=https://api.bgm.tv node sync-bangumi.js
import { writeFileSync, renameSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "anime_characters.json");
const TMP_FILE = path.join(DATA_DIR, "anime_characters.json.tmp");

const DEFAULT_BASES = ["https://api.bangumi.lol", "https://api.bgm.tv"];
const API_BASES = process.env.BANGUMI_API_BASE
  ? [process.env.BANGUMI_API_BASE.replace(/\/+$/, ""), ...DEFAULT_BASES.filter(u => u !== process.env.BANGUMI_API_BASE.replace(/\/+$/, ""))]
  : DEFAULT_BASES;
let activeBase = API_BASES[0];

const USER_AGENT = process.env.BANGUMI_USER_AGENT || "Siuml/draw-guess/1.0.0 (https://github.com/Siuml/draw-guess)";
const SUBJECT_LIMIT = Number(process.env.BANGUMI_SUBJECT_LIMIT || 30);
const MAX_CHARS = Number(process.env.BANGUMI_MAX_CHARS || 500);

async function bgmFetch(urlPath, options = {}) {
  const candidates = [activeBase, ...API_BASES.filter(u => u !== activeBase)];
  let lastErr = null;
  for (const base of candidates) {
    try {
      const resp = await fetch(`${base}${urlPath}`, {
        ...options,
        headers: {
          "Accept": "application/json",
          "User-Agent": USER_AGENT,
          ...(options.headers || {})
        }
      });
      if (!resp.ok) throw new Error(`Bangumi API error: ${resp.status} ${urlPath} (${base})`);
      if (base !== activeBase) {
        console.log(`  Switched Bangumi source to ${base}`);
        activeBase = base;
      }
      return await resp.json();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("All Bangumi API sources failed");
}

function getCnName(infobox) {
  if (!Array.isArray(infobox)) return "";
  const hit = infobox.find(item => item && item.key === "简体中文名");
  return typeof hit?.value === "string" ? hit.value.trim() : "";
}

async function fetchTopAnime(limit) {
  // type=2 动画, sort=heat 按热度
  const data = await bgmFetch(`/v0/subjects?type=2&sort=heat&limit=${Math.min(limit, 50)}&offset=0`);
  return Array.isArray(data.data) ? data.data : [];
}

async function fetchSubjectCharacters(subjectId) {
  const data = await bgmFetch(`/v0/subjects/${subjectId}/characters`);
  return Array.isArray(data) ? data : [];
}

async function fetchCharacterDetail(characterId) {
  return bgmFetch(`/v0/characters/${characterId}`);
}

async function main() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  console.log(`Fetching anime characters from Bangumi API (sources: ${API_BASES.join(", ")})...`);

  const subjects = await fetchTopAnime(SUBJECT_LIMIT);
  console.log(`  Got ${subjects.length} top anime subjects`);

  const seenIds = new Set();
  const characters = [];

  for (const subj of subjects) {
    if (characters.length >= MAX_CHARS) break;
    const animeCn = subj.name_cn || subj.name || "";
    const animeJp = subj.name || "";
    let charList = [];
    try {
      charList = await fetchSubjectCharacters(subj.id);
    } catch (e) {
      console.warn(`  Skip subject ${subj.id}: ${e.message}`);
      continue;
    }

    for (const c of charList) {
      if (characters.length >= MAX_CHARS) break;
      if (!c || seenIds.has(c.id)) continue;
      seenIds.add(c.id);

      let cnName = "";
      let fav = 0;
      try {
        const detail = await fetchCharacterDetail(c.id);
        cnName = getCnName(detail.infobox);
        fav = Number(detail.stat?.collects || 0);
      } catch {
        // 详情拉取失败时保留列表中的基础字段，不中断整体同步
      }

      const displayName = cnName || c.name || "";
      characters.push({
        id: c.id,
        name: displayName,
        name_cn: cnName,
        name_jp: c.name || "",
        image: c.images?.large || c.images?.medium || c.images?.small || "",
        anime: animeCn,
        anime_jp: animeJp,
        anime_en: "",
        favourites: fav
      });
      await new Promise(r => setTimeout(r, 120));
    }
    console.log(`  Progress: ${characters.length}/${MAX_CHARS} (after ${animeCn})`);
  }

  if (characters.length === 0) {
    throw new Error("Fetched 0 characters; keep existing dataset unchanged");
  }

  const dataset = {
    source: `Bangumi API v0 (${activeBase})`,
    updated_at: new Date().toISOString(),
    total: characters.length,
    characters
  };

  // 先写临时文件再原子替换，防止中途失败损坏现有数据集
  writeFileSync(TMP_FILE, JSON.stringify(dataset, null, 2), "utf-8");
  renameSync(TMP_FILE, DATA_FILE);
  console.log(`✅ Saved ${characters.length} characters to ${DATA_FILE}`);
}

main().catch(e => {
  console.error("❌ Failed:", e.message);
  process.exit(1);
});
