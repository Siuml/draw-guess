// AniList 本地数据集 API 模块
import { readFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ANIME_DATA_FILE = path.join(__dirname, "data", "anime_characters.json");
let animeDataset = null;

// Simple rate limiter
const rateLimitStore = new Map();
function rateLimit(maxRequests, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || "unknown";
    const key = ip + ":" + req.path;
    const now = Date.now();
    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    const entry = rateLimitStore.get(key);
    if (now > entry.resetAt) {
      rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count++;
    if (entry.count > maxRequests) {
      return res.status(429).json({ ok: false, message: "Too many requests" });
    }
    next();
  };
}

function loadAnimeDataset() {
  try {
    if (existsSync(ANIME_DATA_FILE)) {
      animeDataset = JSON.parse(readFileSync(ANIME_DATA_FILE, "utf-8"));
      console.log("[AnimeDS] Loaded " + animeDataset.total + " characters from local dataset");
      return true;
    }
  } catch (e) {
    console.error("[AnimeDS] Load error:", e.message);
  }
  return false;
}

export function setupAnimeRoutes(app) {
  loadAnimeDataset();

  app.get("/api/anime/library", rateLimit(60, 60000), async (req, res) => {
    try {
      if (!animeDataset) loadAnimeDataset();
      if (!animeDataset || !animeDataset.characters) {
        return res.json({ ok: true, total: 0, items: [], message: "Dataset not loaded, sync first" });
      }

      const count = Math.min(Number(req.query.count) || 50, 200);
      const keyword = String(req.query.keyword || "").trim().toLowerCase();

      let filtered = animeDataset.characters;
      if (keyword) {
        filtered = filtered.filter(c =>
          c.name.toLowerCase().includes(keyword) ||
          (c.anime_en || "").toLowerCase().includes(keyword) ||
          (c.anime || "").toLowerCase().includes(keyword)
        );
      }

      const shuffled = [...filtered].sort(() => Math.random() - 0.5);
      const items = shuffled.slice(0, count).map(c => ({
        id: c.id,
        name: c.name,
        name_jp: c.name_jp,
        image: c.image,
        anime: c.anime_en || c.anime,
        favourites: c.favourites
      }));

      res.json({
        ok: true,
        total: filtered.length,
        dataset_total: animeDataset.total,
        updated_at: animeDataset.updated_at,
        items
      });
    } catch (e) {
      console.error("[AnimeDS] Library error:", e.message);
      res.status(500).json({ ok: false, message: "Failed to get character library" });
    }
  });

  app.get("/api/anime/random", rateLimit(30, 60000), async (req, res) => {
    try {
      if (!animeDataset) loadAnimeDataset();
      if (!animeDataset || !animeDataset.characters) {
        return res.json({ ok: false, message: "Dataset not loaded" });
      }

      const count = Math.min(Number(req.query.count) || 10, 100);
      const shuffled = [...animeDataset.characters].sort(() => Math.random() - 0.5);
      const materials = shuffled.slice(0, count).map(c => c.name);

      res.json({ ok: true, materials });
    } catch (e) {
      console.error("[AnimeDS] Random error:", e.message);
      res.status(500).json({ ok: false, message: "Failed to get random characters" });
    }
  });

  app.post("/api/anime/sync", rateLimit(5, 3600000), async (req, res) => {
    res.json({ ok: true, message: "Sync started, check status later" });

    try {
      const { execSync } = await import("child_process");
      const scriptPath = path.join(__dirname, "sync-anilist.js");
      execSync("node \"" + scriptPath + "\"", { stdio: "inherit" });
      loadAnimeDataset();
      console.log("[AnimeDS] Sync complete, dataset reloaded");
    } catch (e) {
      console.error("[AnimeDS] Sync error:", e.message);
    }
  });

  app.get("/api/anime/sync-status", async (_req, res) => {
    if (!animeDataset) loadAnimeDataset();
    const exists = existsSync(ANIME_DATA_FILE);
    res.json({
      ok: true,
      loaded: !!animeDataset,
      file_exists: exists,
      total: animeDataset ? animeDataset.total : 0,
      updated_at: animeDataset ? animeDataset.updated_at : null
    });
  });

  console.log("[AnimeDS] Routes registered");
}
