// Anime characters API backed by Cloudflare D1
// Data is initially seeded from backend/auth-demo/data/anime_characters.json (Decision B).

export function registerAnimeRoutes(app) {
  app.get("/api/anime/library", async (c) => {
    try {
      const db = c.env.DB;
      const count = Math.min(Math.max(Number(c.req.query("count")) || 50, 1), 200);
      const keyword = String(c.req.query("keyword") || "").trim();

      const totalRow = await db.prepare("SELECT COUNT(*) as cnt FROM anime_characters").first();
      const datasetTotal = totalRow?.cnt || 0;
      const metaUpdated = await db.prepare("SELECT value FROM anime_meta WHERE key = 'updated_at'").first();

      if (datasetTotal === 0) {
        return c.json({ ok: true, total: 0, dataset_total: 0, updated_at: null, items: [], message: "Dataset not loaded, import seed first" });
      }

      let filteredTotal = datasetTotal;
      let rows;
      if (keyword) {
        const like = `%${keyword}%`;
        const cntRow = await db.prepare(
          `SELECT COUNT(*) as cnt FROM anime_characters
           WHERE lower(name) LIKE lower(?) OR lower(name_cn) LIKE lower(?) OR lower(name_jp) LIKE lower(?)
              OR lower(anime_en) LIKE lower(?) OR lower(anime) LIKE lower(?) OR lower(anime_jp) LIKE lower(?)`
        ).bind(like, like, like, like, like, like).first();
        filteredTotal = cntRow?.cnt || 0;

        const res = await db.prepare(
          `SELECT id, name, name_cn, name_jp, image, COALESCE(NULLIF(anime_en, ''), anime) as anime, favourites
           FROM anime_characters
           WHERE lower(name) LIKE lower(?) OR lower(name_cn) LIKE lower(?) OR lower(name_jp) LIKE lower(?)
              OR lower(anime_en) LIKE lower(?) OR lower(anime) LIKE lower(?) OR lower(anime_jp) LIKE lower(?)
           ORDER BY CASE WHEN name_cn != '' THEN 0 ELSE 1 END, favourites DESC
           LIMIT ?`
        ).bind(like, like, like, like, like, like, count).all();
        rows = res.results || [];
      } else {
        const res = await db.prepare(
          `SELECT id, name, name_cn, name_jp, image, COALESCE(NULLIF(anime_en, ''), anime) as anime, favourites
           FROM anime_characters
           ORDER BY CASE WHEN name_cn != '' THEN 0 ELSE 1 END, RANDOM()
           LIMIT ?`
        ).bind(count).all();
        rows = res.results || [];
      }

      return c.json({
        ok: true,
        total: filteredTotal,
        dataset_total: datasetTotal,
        updated_at: metaUpdated?.value || null,
        items: rows
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "anime_library_error", error: e.message }));
      return c.json({ ok: false, message: "Failed to get character library" }, 500);
    }
  });

  app.get("/api/anime/random", async (c) => {
    try {
      const db = c.env.DB;
      const count = Math.min(Math.max(Number(c.req.query("count")) || 10, 1), 100);
      const res = await db.prepare("SELECT name FROM anime_characters ORDER BY RANDOM() LIMIT ?").bind(count).all();
      const rows = res.results || [];
      if (rows.length === 0) {
        return c.json({ ok: false, message: "Dataset not loaded" });
      }
      return c.json({ ok: true, materials: rows.map(r => r.name) });
    } catch (e) {
      console.error(JSON.stringify({ event: "anime_random_error", error: e.message }));
      return c.json({ ok: false, message: "Failed to get random characters" }, 500);
    }
  });

  // Per Decision B: dataset updates run via local/manual script -> D1 import (avoids 50 subrequest limit on free Workers)
  app.post("/api/anime/sync", async (c) => {
    return c.json(
      {
        ok: false,
        message: "Cloudflare Workers 版本采用离线导入策略：请在本地运行 sync-bangumi.js 并导入 D1。"
      },
      501
    );
  });

  app.get("/api/anime/sync-status", async (c) => {
    try {
      const db = c.env.DB;
      const totalRow = await db.prepare("SELECT COUNT(*) as cnt FROM anime_characters").first();
      const total = totalRow?.cnt || 0;
      const metaRes = await db.prepare("SELECT key, value FROM anime_meta WHERE key IN ('source', 'updated_at')").all();
      const meta = {};
      for (const row of metaRes.results || []) meta[row.key] = row.value;

      return c.json({
        ok: true,
        loaded: total > 0,
        source: meta.source || "d1",
        total,
        updated_at: meta.updated_at || null,
        syncing: false,
        last_sync_at: meta.updated_at || null,
        last_error: null,
        mode: "d1-seed"
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "anime_status_error", error: e.message }));
      return c.json({ ok: false, message: "Failed to read sync status" }, 500);
    }
  });

  // Allow players to add a missing character directly into D1 anime_characters
  app.post("/api/anime/characters", async (c) => {
    try {
      const db = c.env.DB;
      const body = await c.req.json().catch(() => ({}));
      const nameCn = String(body.nameCn || body.name || "").trim().slice(0, 40);
      const anime = String(body.anime || "").trim().slice(0, 60);
      const nameJp = String(body.nameJp || "").trim().slice(0, 40);
      const image = String(body.image || "").trim().slice(0, 300);

      if (!nameCn) {
        return c.json({ ok: false, message: "请输入角色名称" }, 400);
      }

      // Check existing by Chinese / English / Japanese name (case-insensitive)
      const existing = await db.prepare(
        `SELECT id, name, name_cn, name_jp, image, COALESCE(NULLIF(anime_en, ''), anime) as anime, favourites
         FROM anime_characters
         WHERE lower(name_cn) = lower(?) OR lower(name) = lower(?) OR lower(name_jp) = lower(?)
         LIMIT 1`
      ).bind(nameCn, nameCn, nameCn).first();

      if (existing) {
        // Backfill name_cn if it was empty
        if (!existing.name_cn) {
          await db.prepare("UPDATE anime_characters SET name_cn = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(nameCn, existing.id).run();
          existing.name_cn = nameCn;
        }
        return c.json({ ok: true, created: false, character: existing });
      }

      // Allocate a unique ID in the custom namespace (>= 9000001) so it never collides with AniList IDs
      const maxRow = await db.prepare(
        "SELECT MAX(id) as max_id FROM anime_characters WHERE id >= 9000000"
      ).first();
      const newId = maxRow?.max_id ? Number(maxRow.max_id) + 1 : 9000001;

      await db.prepare(
        `INSERT INTO anime_characters (id, name, name_cn, name_jp, image, anime, anime_jp, anime_en, favourites, source, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, '', ?, 0, 'user-added', datetime('now'))`
      ).bind(newId, nameCn, nameCn, nameJp, image, anime, anime).run();

      return c.json({
        ok: true,
        created: true,
        character: {
          id: newId,
          name: nameCn,
          name_cn: nameCn,
          name_jp: nameJp,
          image,
          anime,
          favourites: 0
        }
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "anime_add_char_error", error: e.message }));
      return c.json({ ok: false, message: "添加角色失败" }, 500);
    }
  });
}
