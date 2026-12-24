// Ito Anime Online (命悬一线 · 二次元线) API routes for Cloudflare Workers + D1
import {
  ITO_THEME_PACKS,
  ITO_ALL_THEMES,
  getThemesByPack,
  generateRoomCode,
  drawUniqueNumbers,
  pickRandomTheme,
  validateClueText,
  evaluateCoopOrder,
  evaluatePairs,
  sanitizeCardsForViewer
} from "../lib/ito-rules.js";

const VALID_PACK_IDS = new Set(ITO_THEME_PACKS.map(p => p.id));
function normalizePack(val) {
  const key = String(val || "anime").trim().toLowerCase();
  return VALID_PACK_IDS.has(key) ? key : "anime";
}

function parseJson(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function clampDuration(val, fallback, min = 15, max = 600) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.round(n), min), max);
}

async function getRoomByCode(db, codeRaw) {
  const code = String(codeRaw || "").trim().toUpperCase();
  if (!code) return null;
  return await db.prepare("SELECT * FROM ito_rooms WHERE code = ?").bind(code).first();
}

async function transitionFromSubmitting(db, room) {
  const cardsRes = await db.prepare(
    "SELECT id FROM ito_cards WHERE room_id = ? AND round_num = ?"
  ).bind(room.id, room.round_num).all();
  const ids = (cardsRes.results || []).map(r => r.id).sort(() => Math.random() - 0.5);
  const nextPhase = room.mode === "pair" ? "pairing" : "ordering";
  const actionDuration = clampDuration(room.action_duration, 120, 15, 600);
  await db.prepare(
    `UPDATE ito_rooms SET phase = ?, order_json = ?, phase_started_at = ?, phase_duration = ?
     WHERE id = ? AND phase = 'submitting'`
  ).bind(nextPhase, JSON.stringify(ids), new Date().toISOString(), actionDuration, room.id).run();
}

async function maybeAutoAdvance(db, room) {
  if (!room.phase_started_at || !room.phase_duration) return room;
  const startedMs = Date.parse(room.phase_started_at);
  const durationSec = Number(room.phase_duration) || 0;
  if (!startedMs || durationSec <= 0) return room;
  if (Date.now() < startedMs + durationSec * 1000) return room;

  if (room.phase === "submitting") {
    await transitionFromSubmitting(db, room);
    return (await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first()) || room;
  }
  if (room.phase === "ordering" || room.phase === "pairing") {
    await finalizeReveal(db, room);
    return (await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first()) || room;
  }
  return room;
}

const VALID_AVATARS = new Set([
  "cat", "fox", "bear", "bunny", "shiba", "penguin", "panda", "frog",
  "capybara", "loopy",
  "duck", "pig", "tiger", "koala", "owl", "deer"
]);
function normalizeAvatar(val) {
  const key = String(val || "cat").trim().toLowerCase();
  return VALID_AVATARS.has(key) ? key : "cat";
}
function normalizeAvatarColor(val) {
  const s = String(val || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : "";
}

async function buildRoomState(db, room, viewerName) {
  const [playersRes, cardsRes, pairsRes, historyRes] = await db.batch([
    db.prepare("SELECT name, is_host, score, total_deviation, guess_bonus_score, avatar_id, avatar_color, joined_at FROM ito_players WHERE room_id = ? ORDER BY id").bind(room.id),
    db.prepare("SELECT * FROM ito_cards WHERE room_id = ? AND round_num = ? ORDER BY id").bind(room.id, room.round_num),
    db.prepare("SELECT * FROM ito_pairs WHERE room_id = ? AND round_num = ? ORDER BY id").bind(room.id, room.round_num),
    db.prepare("SELECT round_num, theme_text, summary_json, created_at FROM ito_round_results WHERE room_id = ? ORDER BY round_num DESC LIMIT 10").bind(room.id)
  ]);

  const players = playersRes.results || [];
  const rawCards = cardsRes.results || [];
  const pairs = pairsRes.results || [];
  const history = (historyRes.results || []).map(r => ({
    round_num: r.round_num,
    theme_text: r.theme_text,
    summary: parseJson(r.summary_json, null),
    created_at: r.created_at
  }));

  const cards = sanitizeCardsForViewer(rawCards, room.phase, viewerName);

  // Normalize order array to contain every current round card ID exactly once
  const storedOrder = parseJson(room.order_json, []);
  const validIds = new Set(rawCards.map(c => c.id));
  const orderIds = storedOrder.filter(id => validIds.has(id));
  for (const c of rawCards) {
    if (!orderIds.includes(c.id)) orderIds.push(c.id);
  }

  const submittedCount = rawCards.filter(c => Boolean(c.submitted_at)).length;
  const nowMs = Date.now();
  const startedMs = room.phase_started_at ? Date.parse(room.phase_started_at) : 0;
  const durationSec = Number(room.phase_duration) || 0;
  const remainingSec = startedMs && durationSec > 0
    ? Math.max(0, Math.ceil((startedMs + durationSec * 1000 - nowMs) / 1000))
    : 0;

  return {
    ok: true,
    room: {
      code: room.code,
      name: room.name,
      host_name: room.host_name,
      mode: room.mode,
      scoring: room.scoring,
      round_num: room.round_num,
      max_rounds: room.max_rounds,
      lives: room.lives,
      submit_duration: clampDuration(room.submit_duration, 90, 15, 300),
      action_duration: clampDuration(room.action_duration, 120, 15, 600),
      use_deviation_rank: Boolean(room.use_deviation_rank),
      use_guess_bonus: Boolean(room.use_guess_bonus),
      theme_pack: normalizePack(room.theme_pack),
      phase: room.phase,
      theme: room.theme_text ? {
        id: room.theme_id,
        category: room.theme_category,
        text: room.theme_text,
        lowHint: room.theme_low_hint,
        highHint: room.theme_high_hint
      } : null,
      order_ids: orderIds,
      phase_started_at: room.phase_started_at,
      phase_duration: durationSec,
      remaining_sec: remainingSec,
      submitted_count: submittedCount,
      total_players: players.length,
      last_summary: parseJson(room.last_summary_json, null)
    },
    players,
    cards,
    pairs,
    history,
    me: viewerName
  };
}

async function startNextRound(db, room, customTheme = null) {
  const playersRes = await db.prepare("SELECT name FROM ito_players WHERE room_id = ? ORDER BY id").bind(room.id).all();
  const players = playersRes.results || [];
  const minPlayers = room.mode === "pair" ? 2 : 2;
  if (players.length < minPlayers) {
    return { error: `至少需要 ${minPlayers} 名玩家才能开局` };
  }

  const prevRes = await db.prepare("SELECT theme_text FROM ito_round_results WHERE room_id = ?").bind(room.id).all();
  const usedTexts = new Set((prevRes.results || []).map(r => r.theme_text));
  const excludeIds = ITO_ALL_THEMES.filter(t => usedTexts.has(t.text)).map(t => t.id);

  const picked = customTheme?.text
    ? {
        id: "custom",
        category: "房主自定义",
        text: String(customTheme.text).trim().slice(0, 60),
        lowHint: String(customTheme.lowHint || "极端低 / 弱 / 少").trim().slice(0, 24),
        highHint: String(customTheme.highHint || "极端高 / 强 / 多").trim().slice(0, 24)
      }
    : pickRandomTheme(excludeIds, room.theme_pack || "anime");

  const nextRound = Number(room.round_num) + 1;
  const numbers = drawUniqueNumbers(players.length);
  const nowIso = new Date().toISOString();
  const submitDuration = clampDuration(room.submit_duration, 90, 15, 300);

  const stmts = [
    db.prepare(
      `UPDATE ito_rooms
       SET round_num = ?, phase = 'submitting',
           theme_id = ?, theme_category = ?, theme_text = ?, theme_low_hint = ?, theme_high_hint = ?,
           order_json = '[]', last_summary_json = '',
           phase_started_at = ?, phase_duration = ?
       WHERE id = ?`
    ).bind(nextRound, picked.id, picked.category, picked.text, picked.lowHint, picked.highHint, nowIso, submitDuration, room.id)
  ];

  for (let i = 0; i < players.length; i++) {
    stmts.push(
      db.prepare(
        `INSERT INTO ito_cards (room_id, round_num, player_name, card_number, clue_text, anime_char_id, anime_char_name, anime_char_image, anime_title, submitted_at)
         VALUES (?, ?, ?, ?, '', NULL, '', '', '', NULL)`
      ).bind(room.id, nextRound, players[i].name, numbers[i])
    );
  }

  await db.batch(stmts);
  return { ok: true };
}

async function finalizeReveal(db, room) {
  const [cardsRes, pairsRes] = await db.batch([
    db.prepare("SELECT * FROM ito_cards WHERE room_id = ? AND round_num = ? ORDER BY id").bind(room.id, room.round_num),
    db.prepare("SELECT * FROM ito_pairs WHERE room_id = ? AND round_num = ? AND status = 'accepted' ORDER BY id").bind(room.id, room.round_num)
  ]);
  const cards = cardsRes.results || [];
  const acceptedPairs = pairsRes.results || [];

  const stmts = [];
  let summary;
  let newLives = room.lives;

  if (room.mode === "pair") {
    summary = evaluatePairs(cards, acceptedPairs);
    for (const [playerName, pts] of Object.entries(summary.score_by_player)) {
      if (pts > 0) {
        stmts.push(
          db.prepare("UPDATE ito_players SET score = score + ? WHERE room_id = ? AND name = ?")
            .bind(pts, room.id, playerName)
        );
      }
    }
  } else {
    const orderIds = parseJson(room.order_json, []);
    const byId = new Map(cards.map(c => [c.id, c]));
    const ordered = [];
    for (const id of orderIds) {
      if (byId.has(id)) {
        ordered.push(byId.get(id));
        byId.delete(id);
      }
    }
    for (const leftover of byId.values()) ordered.push(leftover);

    summary = evaluateCoopOrder(ordered, room.scoring, room.lives, {
      useDeviationRank: Boolean(room.use_deviation_rank),
      useGuessBonus: Boolean(room.use_guess_bonus)
    });
    newLives = summary.new_lives;
    if (summary.score_delta > 0) {
      stmts.push(
        db.prepare("UPDATE ito_players SET score = score + ? WHERE room_id = ?")
          .bind(summary.score_delta, room.id)
      );
    }
    if (room.use_deviation_rank && summary.deviation_by_player) {
      for (const [playerName, dev] of Object.entries(summary.deviation_by_player)) {
        if (dev > 0) {
          stmts.push(
            db.prepare("UPDATE ito_players SET total_deviation = total_deviation + ? WHERE room_id = ? AND name = ?")
              .bind(dev, room.id, playerName)
          );
        }
      }
    }
    if (room.use_guess_bonus && summary.guess_bonus_by_player) {
      for (const [playerName, bonus] of Object.entries(summary.guess_bonus_by_player)) {
        if (bonus > 0) {
          stmts.push(
            db.prepare("UPDATE ito_players SET score = score + ?, guess_bonus_score = guess_bonus_score + ? WHERE room_id = ? AND name = ?")
              .bind(bonus, bonus, room.id, playerName)
          );
        }
      }
    }
  }

  const summaryJson = JSON.stringify(summary);
  // Atomic claim so concurrent polls/clicks never double-score or duplicate history rows
  const claim = await db.prepare(
    `UPDATE ito_rooms
     SET phase = 'reveal', lives = ?, last_summary_json = ?, phase_started_at = ?, phase_duration = 0
     WHERE id = ? AND round_num = ? AND phase IN ('ordering', 'pairing', 'submitting')`
  ).bind(newLives, summaryJson, new Date().toISOString(), room.id, room.round_num).run();

  if (!claim?.meta?.changes) {
    return summary;
  }

  stmts.push(
    db.prepare(
      `INSERT INTO ito_round_results (room_id, round_num, theme_text, summary_json)
       VALUES (?, ?, ?, ?)`
    ).bind(room.id, room.round_num, room.theme_text, summaryJson)
  );

  await db.batch(stmts);
  return summary;
}

export function registerItoRoutes(app) {
  app.get("/api/ito/themes", (c) => {
    const pack = normalizePack(c.req.query("pack") || "anime");
    return c.json({ ok: true, packs: ITO_THEME_PACKS, themes: getThemesByPack(pack) });
  });

  app.post("/api/ito/rooms", async (c) => {
    try {
      const db = c.env.DB;
      const body = await c.req.json().catch(() => ({}));
      const hostName = String(body.hostName || "").trim().slice(0, 20);
      if (!hostName) return c.json({ ok: false, message: "请输入你的昵称" }, 400);

      const roomName = String(body.roomName || "").trim().slice(0, 30) || `${hostName} 的二次元一线`;
      const mode = body.mode === "pair" ? "pair" : "coop";
      const scoring = body.scoring === "classic" ? "classic" : "party";
      const maxRounds = Math.min(Math.max(Number(body.maxRounds) || 3, 1), 10);
      const submitDuration = clampDuration(body.submitDuration, 90, 15, 300);
      const actionDuration = clampDuration(body.actionDuration, 120, 15, 600);
      const useDeviationRank = mode === "coop" && body.useDeviationRank ? 1 : 0;
      const useGuessBonus = mode === "coop" && body.useGuessBonus ? 1 : 0;
      const themePack = normalizePack(body.themePack);
      const avatarId = normalizeAvatar(body.avatarId);
      const avatarColor = normalizeAvatarColor(body.avatarColor);

      const id = crypto.randomUUID();
      let code = generateRoomCode();
      for (let i = 0; i < 6; i++) {
        const exists = await db.prepare("SELECT id FROM ito_rooms WHERE code = ?").bind(code).first();
        if (!exists) break;
        code = generateRoomCode();
      }

      await db.batch([
        db.prepare(
          `INSERT INTO ito_rooms (id, code, name, host_name, mode, scoring, max_rounds, lives, submit_duration, action_duration, use_deviation_rank, use_guess_bonus, theme_pack, phase)
           VALUES (?, ?, ?, ?, ?, ?, ?, 3, ?, ?, ?, ?, ?, 'waiting')`
        ).bind(id, code, roomName, hostName, mode, scoring, maxRounds, submitDuration, actionDuration, useDeviationRank, useGuessBonus, themePack),
        db.prepare(
          `INSERT INTO ito_players (room_id, name, is_host, score, avatar_id, avatar_color) VALUES (?, ?, 1, 0, ?, ?)`
        ).bind(id, hostName, avatarId, avatarColor)
      ]);

      const room = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(id).first();
      return c.json(await buildRoomState(db, room, hostName));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_create_error", error: e.message }));
      return c.json({ ok: false, message: "创建房间失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/join", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在，请检查 6 位房间号" }, 404);

      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim().slice(0, 20);
      if (!name) return c.json({ ok: false, message: "请输入你的昵称" }, 400);

      const avatarId = normalizeAvatar(body.avatarId);
      const avatarColor = normalizeAvatarColor(body.avatarColor);
      const existing = await db.prepare("SELECT id FROM ito_players WHERE room_id = ? AND name = ?").bind(room.id, name).first();
      if (!existing) {
        if (room.phase !== "waiting") {
          return c.json({ ok: false, message: "当前房间已开局，请等待本局结束后再加入" }, 400);
        }
        await db.prepare("INSERT INTO ito_players (room_id, name, is_host, score, avatar_id, avatar_color) VALUES (?, ?, 0, 0, ?, ?)")
          .bind(room.id, name, avatarId, avatarColor).run();
      } else if (body.avatarId !== undefined || body.avatarColor !== undefined) {
        await db.prepare("UPDATE ito_players SET avatar_id = ?, avatar_color = ? WHERE id = ?")
          .bind(avatarId, avatarColor, existing.id).run();
      }

      return c.json(await buildRoomState(db, room, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_join_error", error: e.message }));
      return c.json({ ok: false, message: "加入房间失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/avatar", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim();
      const avatarId = normalizeAvatar(body.avatarId);
      const avatarColor = body.avatarColor !== undefined ? normalizeAvatarColor(body.avatarColor) : null;
      if (!name) return c.json({ ok: false, message: "缺少玩家昵称" }, 400);

      if (avatarColor !== null) {
        await db.prepare("UPDATE ito_players SET avatar_id = ?, avatar_color = ? WHERE room_id = ? AND name = ?")
          .bind(avatarId, avatarColor, room.id, name).run();
      } else {
        await db.prepare("UPDATE ito_players SET avatar_id = ? WHERE room_id = ? AND name = ?")
          .bind(avatarId, room.id, name).run();
      }

      return c.json(await buildRoomState(db, room, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_avatar_error", error: e.message }));
      return c.json({ ok: false, message: "切换形象失败" }, 500);
    }
  });

  app.get("/api/ito/rooms/:code/state", async (c) => {
    try {
      const db = c.env.DB;
      let room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      room = await maybeAutoAdvance(db, room);
      const viewerName = String(c.req.query("name") || "").trim();
      return c.json(await buildRoomState(db, room, viewerName));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_state_error", error: e.message }));
      return c.json({ ok: false, message: "读取房间状态失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/start", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const body = await c.req.json().catch(() => ({}));
      const actor = String(body.name || "").trim();
      if (actor !== room.host_name) return c.json({ ok: false, message: "仅房主可以开始游戏" }, 403);

      // Update room settings when starting from waiting/finished
      if (room.phase === "waiting" || room.phase === "finished") {
        const mode = body.mode === "pair" ? "pair" : (body.mode === "coop" ? "coop" : room.mode);
        const scoring = body.scoring === "classic" ? "classic" : (body.scoring === "party" ? "party" : room.scoring);
        const maxRounds = body.maxRounds ? Math.min(Math.max(Number(body.maxRounds) || 3, 1), 10) : room.max_rounds;
        const submitDuration = body.submitDuration !== undefined
          ? clampDuration(body.submitDuration, room.submit_duration || 90, 15, 300)
          : clampDuration(room.submit_duration, 90, 15, 300);
        const actionDuration = body.actionDuration !== undefined
          ? clampDuration(body.actionDuration, room.action_duration || 120, 15, 600)
          : clampDuration(room.action_duration, 120, 15, 600);
        const useDeviationRank = body.useDeviationRank !== undefined
          ? (mode === "coop" && body.useDeviationRank ? 1 : 0)
          : (mode === "coop" ? (room.use_deviation_rank ? 1 : 0) : 0);
        const useGuessBonus = body.useGuessBonus !== undefined
          ? (mode === "coop" && body.useGuessBonus ? 1 : 0)
          : (mode === "coop" ? (room.use_guess_bonus ? 1 : 0) : 0);
        const themePack = body.themePack !== undefined
          ? normalizePack(body.themePack)
          : normalizePack(room.theme_pack);

        if (room.phase === "finished") {
          await db.batch([
            db.prepare("UPDATE ito_rooms SET mode = ?, scoring = ?, max_rounds = ?, submit_duration = ?, action_duration = ?, use_deviation_rank = ?, use_guess_bonus = ?, theme_pack = ?, round_num = 0, lives = 3, phase = 'waiting' WHERE id = ?")
              .bind(mode, scoring, maxRounds, submitDuration, actionDuration, useDeviationRank, useGuessBonus, themePack, room.id),
            db.prepare("UPDATE ito_players SET score = 0, total_deviation = 0, guess_bonus_score = 0 WHERE room_id = ?").bind(room.id),
            db.prepare("DELETE FROM ito_cards WHERE room_id = ?").bind(room.id),
            db.prepare("DELETE FROM ito_pairs WHERE room_id = ?").bind(room.id),
            db.prepare("DELETE FROM ito_round_results WHERE room_id = ?").bind(room.id)
          ]);
        } else {
          await db.prepare("UPDATE ito_rooms SET mode = ?, scoring = ?, max_rounds = ?, submit_duration = ?, action_duration = ?, use_deviation_rank = ?, use_guess_bonus = ?, theme_pack = ? WHERE id = ?")
            .bind(mode, scoring, maxRounds, submitDuration, actionDuration, useDeviationRank, useGuessBonus, themePack, room.id).run();
        }
      }

      const freshRoom = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      const res = await startNextRound(db, freshRoom, body.customTheme || null);
      if (res.error) return c.json({ ok: false, message: res.error }, 400);

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, actor));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_start_error", error: e.message }));
      return c.json({ ok: false, message: "开局失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/submit", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      if (room.phase !== "submitting") return c.json({ ok: false, message: "当前不是线索提交阶段" }, 400);

      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim();
      const clueText = String(body.clueText || "").trim();
      const animeCharId = body.animeCharId ? Number(body.animeCharId) : null;

      const card = await db.prepare(
        "SELECT * FROM ito_cards WHERE room_id = ? AND round_num = ? AND player_name = ?"
      ).bind(room.id, room.round_num, name).first();
      if (!card) return c.json({ ok: false, message: "未找到你的本轮手牌" }, 403);

      let charName = "";
      let charImage = "";
      let animeTitle = "";
      if (animeCharId) {
        const ch = await db.prepare(
          "SELECT id, name, name_cn, name_jp, image, COALESCE(NULLIF(anime_en, ''), anime) as anime FROM anime_characters WHERE id = ?"
        ).bind(animeCharId).first();
        if (ch) {
          charName = ch.name_cn
            ? ch.name_cn
            : (ch.name_jp ? `${ch.name_jp} (${ch.name})` : ch.name);
          charImage = ch.image || "";
          animeTitle = ch.anime || "";
        }
      }

      const invalidMsg = validateClueText(clueText, Boolean(charName));
      if (invalidMsg) return c.json({ ok: false, message: invalidMsg }, 400);

      await db.prepare(
        `UPDATE ito_cards
         SET clue_text = ?, anime_char_id = ?, anime_char_name = ?, anime_char_image = ?, anime_title = ?, submitted_at = ?
         WHERE id = ?`
      ).bind(clueText, animeCharId, charName, charImage, animeTitle, new Date().toISOString(), card.id).run();

      // Auto-advance to ordering/pairing when everyone has submitted
      const pendingRow = await db.prepare(
        "SELECT COUNT(*) as cnt FROM ito_cards WHERE room_id = ? AND round_num = ? AND submitted_at IS NULL"
      ).bind(room.id, room.round_num).first();
      if ((pendingRow?.cnt || 0) === 0) {
        await transitionFromSubmitting(db, room);
      }

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_submit_error", error: e.message }));
      return c.json({ ok: false, message: "提交线索失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/order", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      if (room.phase !== "ordering") return c.json({ ok: false, message: "当前不是排序阶段" }, 400);

      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim();
      const player = await db.prepare("SELECT id FROM ito_players WHERE room_id = ? AND name = ?").bind(room.id, name).first();
      if (!player) return c.json({ ok: false, message: "你不在该房间中" }, 403);

      const incoming = Array.isArray(body.orderIds) ? body.orderIds.map(Number) : [];
      const cardsRes = await db.prepare("SELECT id FROM ito_cards WHERE room_id = ? AND round_num = ?").bind(room.id, room.round_num).all();
      const validIds = new Set((cardsRes.results || []).map(r => r.id));
      const cleanOrder = [];
      const seen = new Set();
      for (const id of incoming) {
        if (validIds.has(id) && !seen.has(id)) {
          cleanOrder.push(id);
          seen.add(id);
        }
      }
      for (const id of validIds) {
        if (!seen.has(id)) cleanOrder.push(id);
      }

      await db.prepare("UPDATE ito_rooms SET order_json = ? WHERE id = ? AND phase = 'ordering'")
        .bind(JSON.stringify(cleanOrder), room.id).run();

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_order_error", error: e.message }));
      return c.json({ ok: false, message: "更新排序失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/guess", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      if (room.mode !== "coop" || !room.use_guess_bonus) {
        return c.json({ ok: false, message: "本局未开启翻牌前竞猜规则" }, 400);
      }
      if (room.phase !== "ordering") return c.json({ ok: false, message: "当前不是排序竞猜阶段" }, 400);

      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim();
      const target = String(body.target || "").trim();
      if (!target) return c.json({ ok: false, message: "请选择一个竞猜选项" }, 400);

      const card = await db.prepare(
        "SELECT id FROM ito_cards WHERE room_id = ? AND round_num = ? AND player_name = ?"
      ).bind(room.id, room.round_num, name).first();
      if (!card) return c.json({ ok: false, message: "未找到你的本轮手牌" }, 403);

      if (target !== "perfect") {
        const targetCard = await db.prepare(
          "SELECT id FROM ito_cards WHERE room_id = ? AND round_num = ? AND id = ?"
        ).bind(room.id, room.round_num, Number(target)).first();
        if (!targetCard) return c.json({ ok: false, message: "无效的竞猜卡片" }, 400);
      }

      await db.prepare("UPDATE ito_cards SET guess_target = ? WHERE id = ?").bind(target, card.id).run();
      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_guess_error", error: e.message }));
      return c.json({ ok: false, message: "提交竞猜失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/pair-request", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      if (room.phase !== "pairing") return c.json({ ok: false, message: "当前不是牵红线阶段" }, 400);

      const body = await c.req.json().catch(() => ({}));
      const fromPlayer = String(body.name || "").trim();
      const toPlayer = String(body.target || "").trim();
      if (!fromPlayer || !toPlayer || fromPlayer === toPlayer) {
        return c.json({ ok: false, message: "请选择一位其他玩家牵红线" }, 400);
      }

      // Check if either player is already locked in an accepted pair
      const locked = await db.prepare(
        `SELECT id FROM ito_pairs
         WHERE room_id = ? AND round_num = ? AND status = 'accepted'
           AND (from_player IN (?, ?) OR to_player IN (?, ?))`
      ).bind(room.id, room.round_num, fromPlayer, toPlayer, fromPlayer, toPlayer).first();
      if (locked) return c.json({ ok: false, message: "你或对方已经牵好红线了" }, 400);

      // If target already sent us a pending invite, auto-accept both ways!
      const reverse = await db.prepare(
        `SELECT id FROM ito_pairs
         WHERE room_id = ? AND round_num = ? AND status = 'pending' AND from_player = ? AND to_player = ?`
      ).bind(room.id, room.round_num, toPlayer, fromPlayer).first();

      if (reverse) {
        await db.batch([
          db.prepare("UPDATE ito_pairs SET status = 'accepted' WHERE id = ?").bind(reverse.id),
          db.prepare(
            `UPDATE ito_pairs SET status = 'rejected'
             WHERE room_id = ? AND round_num = ? AND status = 'pending' AND id != ?
               AND (from_player IN (?, ?) OR to_player IN (?, ?))`
          ).bind(room.id, room.round_num, reverse.id, fromPlayer, toPlayer, fromPlayer, toPlayer)
        ]);
      } else {
        await db.prepare(
          "DELETE FROM ito_pairs WHERE room_id = ? AND round_num = ? AND status = 'pending' AND from_player = ?"
        ).bind(room.id, room.round_num, fromPlayer).run();
        await db.prepare(
          "INSERT INTO ito_pairs (room_id, round_num, from_player, to_player, status) VALUES (?, ?, ?, ?, 'pending')"
        ).bind(room.id, room.round_num, fromPlayer, toPlayer).run();
      }

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, fromPlayer));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_pair_req_error", error: e.message }));
      return c.json({ ok: false, message: "发送红线邀请失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/pair-respond", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);
      if (room.phase !== "pairing") return c.json({ ok: false, message: "当前不是牵红线阶段" }, 400);

      const body = await c.req.json().catch(() => ({}));
      const name = String(body.name || "").trim();
      const pairId = Number(body.pairId);
      const accept = Boolean(body.accept);

      const pair = await db.prepare(
        "SELECT * FROM ito_pairs WHERE id = ? AND room_id = ? AND round_num = ? AND status = 'pending'"
      ).bind(pairId, room.id, room.round_num).first();
      if (!pair || pair.to_player !== name) {
        return c.json({ ok: false, message: "邀请已失效" }, 400);
      }

      if (accept) {
        await db.batch([
          db.prepare("UPDATE ito_pairs SET status = 'accepted' WHERE id = ?").bind(pair.id),
          db.prepare(
            `UPDATE ito_pairs SET status = 'rejected'
             WHERE room_id = ? AND round_num = ? AND status = 'pending' AND id != ?
               AND (from_player IN (?, ?) OR to_player IN (?, ?))`
          ).bind(room.id, room.round_num, pair.id, pair.from_player, pair.to_player, pair.from_player, pair.to_player)
        ]);
      } else {
        await db.prepare("UPDATE ito_pairs SET status = 'rejected' WHERE id = ?").bind(pair.id).run();
      }

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, name));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_pair_resp_error", error: e.message }));
      return c.json({ ok: false, message: "处理邀请失败" }, 500);
    }
  });

  app.post("/api/ito/rooms/:code/advance", async (c) => {
    try {
      const db = c.env.DB;
      const room = await getRoomByCode(db, c.req.param("code"));
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const body = await c.req.json().catch(() => ({}));
      const actor = String(body.name || "").trim();
      if (actor !== room.host_name) return c.json({ ok: false, message: "仅房主可以推进阶段" }, 403);

      if (room.phase === "submitting") {
        await transitionFromSubmitting(db, room);
      } else if (room.phase === "ordering" || room.phase === "pairing") {
        await finalizeReveal(db, room);
      } else if (room.phase === "reveal") {
        const gameOver = (room.mode === "coop" && room.scoring === "classic" && room.lives <= 0)
          || room.round_num >= room.max_rounds;
        if (gameOver) {
          await db.prepare("UPDATE ito_rooms SET phase = 'finished', phase_started_at = NULL, phase_duration = 0 WHERE id = ?")
            .bind(room.id).run();
        } else {
          const res = await startNextRound(db, room, body.customTheme || null);
          if (res.error) return c.json({ ok: false, message: res.error }, 400);
        }
      }

      const updated = await db.prepare("SELECT * FROM ito_rooms WHERE id = ?").bind(room.id).first();
      return c.json(await buildRoomState(db, updated, actor));
    } catch (e) {
      console.error(JSON.stringify({ event: "ito_advance_error", error: e.message }));
      return c.json({ ok: false, message: "推进阶段失败" }, 500);
    }
  });
}
