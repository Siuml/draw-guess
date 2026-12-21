// 从 AniList 下载动漫角色数据集
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "anime_characters.json");

const ANILIST_API = "https://graphql.anilist.co";

// 每次请求的角色数
const PER_PAGE = 50;
// 总共获取的角色数
const TOTAL = 500;

const query = `
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    characters(sort: FAVOURITES_DESC) {
      id
      name { full native }
      image { large medium }
      media(sort: POPULARITY_DESC, perPage: 1) {
        nodes {
          title { romaji english native }
        }
      }
      favourites
    }
  }
}`;

async function fetchPage(page) {
  const resp = await fetch(ANILIST_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query, variables: { page, perPage: PER_PAGE } })
  });

  if (!resp.ok) throw new Error(`AniList API error: ${resp.status}`);
  const data = await resp.json();
  return (data.data.Page.characters || []).map(c => ({
    id: c.id,
    name: c.name.full,
    name_jp: c.name.native,
    image: c.image.large || c.image.medium,
    anime: c.media.nodes[0]?.title?.romaji || "",
    anime_jp: c.media.nodes[0]?.title?.native || "",
    anime_en: c.media.nodes[0]?.title?.english || "",
    favourites: c.favourites
  }));
}

async function main() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

  console.log(`Fetching top ${TOTAL} anime characters from AniList...`);
  const allChars = [];
  const pages = Math.ceil(TOTAL / PER_PAGE);

  for (let page = 1; page <= pages; page++) {
    const chars = await fetchPage(page);
    allChars.push(...chars);
    console.log(`  Page ${page}/${pages}: got ${chars.length} characters (total: ${allChars.length})`);
    // Rate limit: wait 500ms between requests
    if (page < pages) await new Promise(r => setTimeout(r, 500));
  }

  const dataset = {
    source: "AniList GraphQL API",
    updated_at: new Date().toISOString(),
    total: allChars.length,
    characters: allChars
  };

  writeFileSync(DATA_FILE, JSON.stringify(dataset, null, 2), "utf-8");
  console.log(`✅ Saved ${allChars.length} characters to ${DATA_FILE}`);
}

main().catch(e => {
  console.error("❌ Failed:", e.message);
  process.exit(1);
});
