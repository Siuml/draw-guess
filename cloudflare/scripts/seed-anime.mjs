import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const inputPath = path.resolve(__dirname, "..", "..", "backend", "auth-demo", "data", "anime_characters.json");
const outPath = path.resolve(__dirname, "..", "seeds", "anime_seed.sql");

function esc(val) {
  return `'${String(val ?? "").replace(/'/g, "''")}'`;
}

const data = JSON.parse(readFileSync(inputPath, "utf-8"));
const chars = Array.isArray(data.characters) ? data.characters : [];

const lines = [];
lines.push(
  `INSERT OR REPLACE INTO anime_meta (key, value, updated_at) VALUES ('source', ${esc(data.source || "AniList GraphQL API")}, datetime('now'));`
);
lines.push(
  `INSERT OR REPLACE INTO anime_meta (key, value, updated_at) VALUES ('updated_at', ${esc(data.updated_at || new Date().toISOString())}, datetime('now'));`
);

for (const c of chars) {
  const id = Number(c.id);
  if (!Number.isInteger(id)) continue;
  const fav = Number.isFinite(Number(c.favourites)) ? Number(c.favourites) : 0;
  lines.push(
    `INSERT OR REPLACE INTO anime_characters (id, name, name_cn, name_jp, image, anime, anime_jp, anime_en, favourites, source, updated_at) VALUES (${id}, ${esc(c.name)}, ${esc(c.name_cn)}, ${esc(c.name_jp)}, ${esc(c.image)}, ${esc(c.anime)}, ${esc(c.anime_jp)}, ${esc(c.anime_en)}, ${fav}, ${esc(data.source || "")}, datetime('now'));`
  );
}

writeFileSync(outPath, lines.join("\n") + "\n", "utf-8");
console.log(`Generated ${chars.length} INSERT statements -> ${outPath}`);
