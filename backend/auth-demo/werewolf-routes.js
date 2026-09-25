// Werewolf Game Routes v2
import { v4 as uuidv4 } from "uuid";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let getDb, saveDb, dbAll, dbGet, dbRun, generateCode;

export function setupWerewolfRoutes(app, deps) {
  getDb = deps.getDb;
  saveDb = deps.saveDb;
  dbAll = deps.dbAll;
  dbGet = deps.dbGet;
  dbRun = deps.dbRun;
  generateCode = deps.generateCode;

  // Lazy init tables on first API call
  let tablesReady = false;
  const consumedPhaseKeys = new Map();
  async function ensureTables() {
    if (tablesReady) return;
    const db = await getDb();
    db.run("CREATE TABLE IF NOT EXISTS ww_rooms (id TEXT PRIMARY KEY, code TEXT UNIQUE NOT NULL, name TEXT DEFAULT '', host_name TEXT NOT NULL, wolf_count INTEGER DEFAULT 1, civilian_count INTEGER DEFAULT 2, angel_count INTEGER DEFAULT 1, blank_count INTEGER DEFAULT 1, wolf_word TEXT DEFAULT '', civilian_word TEXT DEFAULT '', blank_hint TEXT DEFAULT '', phase TEXT DEFAULT 'waiting', phase_started_at TEXT, phase_duration INTEGER DEFAULT 0, round_num INTEGER DEFAULT 0, winner TEXT, created_at TEXT DEFAULT (datetime('now')))");
    db.run("CREATE TABLE IF NOT EXISTS ww_players (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES ww_rooms(id), name TEXT NOT NULL, role TEXT, alive INTEGER DEFAULT 1, is_host INTEGER DEFAULT 0, can_see_roles INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))");
    db.run("CREATE TABLE IF NOT EXISTS ww_votes (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES ww_rooms(id), round_num INTEGER, voter TEXT, target TEXT, created_at TEXT DEFAULT (datetime('now')))");
    db.run("CREATE TABLE IF NOT EXISTS ww_night_actions (id INTEGER PRIMARY KEY AUTOINCREMENT, room_id TEXT REFERENCES ww_rooms(id), round_num INTEGER, actor TEXT, target TEXT, created_at TEXT DEFAULT (datetime('now')))");
    const wwRoomCols = dbAll("PRAGMA table_info(ww_rooms)").map(c => c.name);
    if (!wwRoomCols.includes("civilian_hint")) db.run("ALTER TABLE ww_rooms ADD COLUMN civilian_hint TEXT DEFAULT ''");
    if (!wwRoomCols.includes("pending_blank_name")) db.run("ALTER TABLE ww_rooms ADD COLUMN pending_blank_name TEXT DEFAULT ''");
    if (!wwRoomCols.includes("speak_order_json")) db.run("ALTER TABLE ww_rooms ADD COLUMN speak_order_json TEXT DEFAULT ''");
    if (!wwRoomCols.includes("current_speaker")) db.run("ALTER TABLE ww_rooms ADD COLUMN current_speaker TEXT DEFAULT ''");
    if (!wwRoomCols.includes("speak_round")) db.run("ALTER TABLE ww_rooms ADD COLUMN speak_round INTEGER DEFAULT 0");
    saveDb();
    tablesReady = true;
  }

  // ====== Create Room ======
  app.post("/api/werewolf/rooms", async (req, res) => {
    try {
      await ensureTables();
      const { host_name, wolf_count, civilian_count, angel_count, blank_count, room_name } = req.body || {};
      if (!host_name || !host_name.trim()) return res.status(400).json({ ok: false, message: "请输入昵称" });
      const wc = Math.max(0, Number(wolf_count) || 0);
      const cc = Math.max(1, Number(civilian_count) || 1);
      const ac = Math.max(0, Number(angel_count) || 0);
      const bc = Math.max(1, Number(blank_count) || 1);
      const db = await getDb();
      const roomId = uuidv4();
      let code = generateCode();
      while (dbGet("SELECT id FROM ww_rooms WHERE code = ?", [code])) code = generateCode();
      dbRun("INSERT INTO ww_rooms (id,code,name,host_name,wolf_count,civilian_count,angel_count,blank_count) VALUES (?,?,?,?,?,?,?,?)",
        [roomId, code, (room_name || "").trim(), host_name.trim(), wc, cc, ac, bc]);
      dbRun("INSERT INTO ww_players (room_id,name,is_host) VALUES (?,?,1)", [roomId, host_name.trim()]);
      saveDb();
      res.json({ ok: true, room: { id: roomId, code, name: room_name || "", host_name: host_name.trim(), wolf_count: wc, civilian_count: cc, angel_count: ac, blank_count: bc } });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Get Room Info ======
  app.get("/api/werewolf/rooms/:code", async (req, res) => {
    try {
      await ensureTables();
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      const players = dbAll("SELECT name, role, alive, is_host FROM ww_players WHERE room_id = ? ORDER BY id", [room.id]);
      const phase = room.phase || "waiting";
      const safePlayers = players.map(p => {
        const sp = { name: p.name, alive: !!p.alive, is_host: !!p.is_host, role: "???" };
        if (phase === "finished") sp.role = p.role;
        else if (phase !== "waiting" && phase !== "setup") {
          if (!p.alive && (p.role === "wolf" || p.role === "blank")) sp.role = p.role;
        }
        return sp;
      });
      const now = Date.now();
      const phaseStartedAt = room.phase_started_at ? new Date(room.phase_started_at).getTime() : now;
      const phaseDuration = room.phase_duration || 0;
      const remaining = Math.max(0, Math.ceil((phaseStartedAt + phaseDuration - now) / 1000));
      const { wolf_word, civilian_word, civilian_hint, blank_hint, pending_blank_name, speak_order_json, ...safeRoom } = room;
      let speak_order = [];
      try { speak_order = JSON.parse(room.speak_order_json || "[]"); } catch (e) { speak_order = []; }
      res.json({ ok: true, room: { ...safeRoom, phase_remaining: remaining, phase_duration: phaseDuration, speak_order }, players: safePlayers });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Get My Info (PRIVATE - only shows my role) ======
  app.get("/api/werewolf/rooms/:code/me", async (req, res) => {
    try {
      await ensureTables();
      const name = req.query.name;
      if (!name) return res.status(400).json({ ok: false, message: "缺少昵称" });
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id = ? AND name = ?", [room.id, name]);
      if (!player) return res.status(404).json({ ok: false, message: "你不在这个房间" });
      const phase = room.phase || "waiting";
      const allPlayers = dbAll("SELECT name, role, alive FROM ww_players WHERE room_id = ? ORDER BY id", [room.id]);

      const roleVisible = phase === "finished" || player.role === "angel";

      const me = {
        name: player.name,
        role: roleVisible ? player.role : null,
        role_visible: roleVisible,
        alive: !!player.alive,
        is_host: !!player.is_host,
        word: null,
        can_guess: false,
        can_night_act: false,
        is_word_setter: false,
        all_roles: null,
        dead_players: allPlayers.filter(p => !p.alive).map(p => ({
          name: p.name, role: (p.role === "wolf" || p.role === "blank") ? p.role : "???"
        }))
      };

      // Word setter: angel (if exists) or host
      if (phase === "setup") {
        if (room.angel_count > 0 && player.role === "angel") me.is_word_setter = true;
        if (room.angel_count === 0 && player.is_host) me.is_word_setter = true;
      }

      if (phase === "finished" || !player.alive) {
        me.all_roles = allPlayers.map(p => ({ name: p.name, role: p.role }));
      }

      if (phase !== "waiting" && phase !== "setup") {
        if (player.role === "angel") { me.word = "🐺" + room.wolf_word + " | 👤" + room.civilian_word; }
        else if (player.role === "wolf") { me.word = room.wolf_word; }
        else if (player.role === "civilian") { me.word = room.civilian_word; }
        else if (player.role === "blank") { me.word = "👤平民提示: " + (room.civilian_hint || "?") + " | 📋白板提示: " + (room.blank_hint || "?"); }
        if (player.role === "blank" && player.alive) {
          const guessPhases = phase === "discussion" || phase === "voting" || phase === "voting2" || phase === "endgame" || phase === "blank_guess";
          me.can_guess = guessPhases && (phase !== "blank_guess" || room.pending_blank_name === player.name);
        }
        if (phase === "endgame" && player.role === "angel" && player.alive) {
          me.can_night_act = true;
        }
      }
      res.json({ ok: true, me });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Join Room ======
  app.post("/api/werewolf/rooms/:code/join", async (req, res) => {
    try {
      await ensureTables();
      const { name } = req.body || {};
      if (!name || !name.trim()) return res.status(400).json({ ok: false, message: "请输入昵称" });
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase && room.phase !== "waiting") return res.status(400).json({ ok: false, message: "游戏已开始" });
      const memberName = name.trim();
      const existing = dbGet("SELECT id FROM ww_players WHERE room_id = ? AND name = ?", [room.id, memberName]);
      if (existing) return res.status(409).json({ ok: false, message: "昵称已被使用" });
      const totalRoles = room.wolf_count + room.civilian_count + room.angel_count + room.blank_count;
      const currentCount = dbGet("SELECT COUNT(*) as cnt FROM ww_players WHERE room_id = ?", [room.id]);
      if ((currentCount?.cnt || 0) >= totalRoles) return res.status(400).json({ ok: false, message: "房间人数已满" });
      dbRun("INSERT INTO ww_players (room_id,name) VALUES (?,?)", [room.id, memberName]);
      saveDb();
      res.json({ ok: true, room_code: room.code, member_name: memberName });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Leave Room ======
  app.post("/api/werewolf/rooms/:code/leave", async (req, res) => {
    try {
      await ensureTables();
      const { name } = req.body || {};
      if (!name || !name.trim()) return res.status(400).json({ ok: false, message: "请输入昵称" });
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase && room.phase !== "waiting") return res.status(400).json({ ok: false, message: "游戏进行中，无法离开" });
      const memberName = name.trim();
      const player = dbGet("SELECT id, name, is_host FROM ww_players WHERE room_id = ? AND name = ?", [room.id, memberName]);
      if (!player) return res.status(404).json({ ok: false, message: "你不在这个房间" });
      dbRun("DELETE FROM ww_players WHERE id = ?", [player.id]);
      const remaining = dbAll("SELECT id, name, is_host FROM ww_players WHERE room_id = ? ORDER BY id", [room.id]);
      if (remaining.length === 0) {
        dbRun("DELETE FROM ww_rooms WHERE id = ?", [room.id]);
        dbRun("DELETE FROM ww_votes WHERE room_id = ?", [room.id]);
        dbRun("DELETE FROM ww_night_actions WHERE room_id = ?", [room.id]);
      } else if (memberName === room.host_name) {
        dbRun("UPDATE ww_rooms SET host_name = ? WHERE id = ?", [remaining[0].name, room.id]);
        dbRun("UPDATE ww_players SET is_host = 1 WHERE id = ?", [remaining[0].id]);
      }
      saveDb();
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Start Game: assign ALL roles, enter setup ======
  app.post("/api/werewolf/rooms/:code/start", async (req, res) => {
    try {
      await ensureTables();
      const { name } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase && room.phase !== "waiting") return res.status(400).json({ ok: false, message: "游戏已开始" });
      const hostPlayer = dbGet("SELECT * FROM ww_players WHERE room_id = ? AND name = ?", [room.id, name]);
      if (!hostPlayer || !hostPlayer.is_host) return res.status(403).json({ ok: false, message: "只有房主可开始" });

      const players = dbAll("SELECT * FROM ww_players WHERE room_id = ?", [room.id]);
      const totalRoles = room.wolf_count + room.civilian_count + room.angel_count + room.blank_count;
      if (players.length !== totalRoles) {
        const msg = players.length < totalRoles
          ? `人数不足(需${totalRoles}人, 现有${players.length}人)`
          : `人数过多(需${totalRoles}人, 现有${players.length}人)`;
        return res.status(400).json({ ok: false, message: msg });
      }

      // Assign ALL roles randomly
      const roleList = [];
      for (let i = 0; i < room.wolf_count; i++) roleList.push("wolf");
      for (let i = 0; i < room.civilian_count; i++) roleList.push("civilian");
      for (let i = 0; i < room.angel_count; i++) roleList.push("angel");
      for (let i = 0; i < room.blank_count; i++) roleList.push("blank");
      const shuffled = [...roleList].sort(() => Math.random() - 0.5);
      const shuffledPlayers = [...players].sort(() => Math.random() - 0.5);
      for (let i = 0; i < shuffledPlayers.length; i++) {
        dbRun("UPDATE ww_players SET role=?, alive=1 WHERE id=?", [shuffled[i], shuffledPlayers[i].id]);
      }

      dbRun("UPDATE ww_rooms SET phase='setup' WHERE id=?", [room.id]);
      saveDb();

      res.json({ ok: true, phase: "setup", need_words: true, setter: room.angel_count > 0 ? "angel" : "host" });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Set Words ======
  app.post("/api/werewolf/rooms/:code/set-words", async (req, res) => {
    try {
      await ensureTables();
      const { name, wolf_word, civilian_word, civilian_hint, blank_hint } = req.body || {};
      if (!wolf_word || !civilian_word || !civilian_hint || !blank_hint) return res.status(400).json({ ok: false, message: "请填写所有四个词" });
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "setup") return res.status(400).json({ ok: false, message: "不在设词阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player) return res.status(403).json({ ok: false, message: "不在房间" });
      const canSet = (room.angel_count > 0 && player.role === "angel") || (room.angel_count === 0 && player.is_host);
      if (!canSet) return res.status(403).json({ ok: false, message: "不是你设词" });

      dbRun("UPDATE ww_rooms SET wolf_word=?,civilian_word=?,civilian_hint=?,blank_hint=?,pending_blank_name='' WHERE id=?", [wolf_word.trim(), civilian_word.trim(), civilian_hint.trim(), blank_hint.trim(), room.id]);

      // Determine initial phase
      let initPhase, initDuration;
      if (room.wolf_count === 0) {
        initPhase = room.angel_count > 0 ? "endgame" : "discussion";
        initDuration = room.angel_count > 0 ? 30000 : 180000;
      } else {
        initPhase = "discussion"; initDuration = 180000;
      }
      let speakOrderJson = "";
      let currentSpeaker = "";
      let speakRound = 0;
      if (initPhase === "discussion") {
        const order = buildSpeakOrder(room, db);
        speakOrderJson = JSON.stringify(order);
        currentSpeaker = order[0] || "";
        speakRound = 1;
      }
      dbRun("UPDATE ww_rooms SET phase=?,phase_started_at=?,phase_duration=?,round_num=1,speak_order_json=?,current_speaker=?,speak_round=? WHERE id=?", [initPhase, new Date().toISOString(), initDuration, speakOrderJson, currentSpeaker, speakRound, room.id]);
      saveDb();
      res.json({ ok: true, phase: initPhase });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== End Discussion ======
  app.post("/api/werewolf/rooms/:code/end-discussion", async (req, res) => {
    try {
      await ensureTables();
      const { name } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "discussion") return res.status(400).json({ ok: false, message: "不在讨论阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || !player.is_host) return res.status(403).json({ ok: false, message: "仅房主可操作" });
      dbRun("UPDATE ww_rooms SET phase='voting',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);
      saveDb();
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Adjust Discussion Time ======
  app.post("/api/werewolf/rooms/:code/adjust-discussion", async (req, res) => {
    try {
      await ensureTables();
      const { name, delta } = req.body || {};
      const deltaSec = Number(delta);
      if (deltaSec !== 30 && deltaSec !== -30) return res.status(400).json({ ok: false, message: "只能调整30秒" });
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "discussion") return res.status(400).json({ ok: false, message: "不在讨论阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || !player.is_host) return res.status(403).json({ ok: false, message: "仅房主可操作" });
      const now = Date.now();
      const startedAt = room.phase_started_at ? new Date(room.phase_started_at).getTime() : now;
      const remainingMs = Math.max(0, startedAt + (room.phase_duration || 0) - now);
      const newRemainingMs = remainingMs + deltaSec * 1000;
      if (newRemainingMs <= 0) {
        dbRun("UPDATE ww_rooms SET phase='voting',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);
      } else {
        dbRun("UPDATE ww_rooms SET phase_started_at=?,phase_duration=? WHERE id=?", [new Date().toISOString(), newRemainingMs, room.id]);
      }
      saveDb();
      const updated = dbGet("SELECT * FROM ww_rooms WHERE id = ?", [room.id]);
      const uStarted = updated.phase_started_at ? new Date(updated.phase_started_at).getTime() : Date.now();
      res.json({ ok: true, phase: updated.phase, phase_remaining: Math.max(0, Math.ceil((uStarted + (updated.phase_duration || 0) - Date.now()) / 1000)) });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Next Speaker ======
  app.post("/api/werewolf/rooms/:code/next-speaker", async (req, res) => {
    try {
      await ensureTables();
      const { name } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "discussion") return res.status(400).json({ ok: false, message: "不在讨论阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || !player.alive) return res.status(403).json({ ok: false, message: "当前无法发言" });
      if (room.current_speaker && room.current_speaker !== name) return res.status(403).json({ ok: false, message: "还没轮到你发言" });
      const players = dbAll("SELECT * FROM ww_players WHERE room_id=? AND alive=1", [room.id]);
      const order = parseSpeakOrder(room);
      const aliveNames = new Set(players.map(p => p.name));
      const aliveOrder = order.filter(n => aliveNames.has(n));
      if (!aliveNames.has(name)) return res.status(403).json({ ok: false, message: "当前无法发言" });
      let next = name;
      let wrapped = false;
      if (aliveOrder.length > 1) {
        const idx = aliveOrder.indexOf(name);
        if (idx < 0) {
          next = firstAliveInOrder(aliveOrder, players) || name;
        } else {
          const start = (idx + 1) % aliveOrder.length;
          next = aliveOrder[start];
          wrapped = start <= idx;
        }
      }
      const nextRound = wrapped ? (room.speak_round || 0) + 1 : (room.speak_round || 1);
      dbRun("UPDATE ww_rooms SET current_speaker=?,speak_round=? WHERE id=?", [next, nextRound, room.id]);
      saveDb();
      res.json({ ok: true, current_speaker: next, speak_round: nextRound });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Vote ======
  app.post("/api/werewolf/rooms/:code/vote", async (req, res) => {
    try {
      await ensureTables();
      const { name, target } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "voting" && room.phase !== "voting2") return res.status(400).json({ ok: false, message: "不在投票阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || !player.alive) return res.status(400).json({ ok: false, message: "无法投票" });
      if (name === target) return res.status(400).json({ ok: false, message: "不能投自己" });
      const tp = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, target]);
      if (!tp || !tp.alive) return res.status(400).json({ ok: false, message: "目标无效" });
      dbRun("DELETE FROM ww_votes WHERE room_id=? AND voter=? AND round_num=?", [room.id, name, room.round_num]);
      dbRun("INSERT INTO ww_votes (room_id,round_num,voter,target) VALUES (?,?,?,?)", [room.id, room.round_num, name, target]);
      saveDb();
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Night Kill ======
  app.post("/api/werewolf/rooms/:code/kill", async (req, res) => {
    try {
      await ensureTables();
      const { name, target } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (room.phase !== "night" && room.phase !== "endgame") return res.status(400).json({ ok: false, message: "不在黑夜阶段" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || !player.alive) return res.status(400).json({ ok: false, message: "无法行动" });
      const tp = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, target]);
      if (!tp || !tp.alive) return res.status(400).json({ ok: false, message: "目标无效" });
      if (room.phase === "endgame" && player.role !== "angel") return res.status(403).json({ ok: false, message: "终局仅天使可行动" });
      const existing = dbGet("SELECT id FROM ww_night_actions WHERE room_id=? AND round_num=? AND actor=?", [room.id, room.round_num, name]);
      if (existing) return res.status(400).json({ ok: false, message: "已行动过" });
      dbRun("INSERT INTO ww_night_actions (room_id,round_num,actor,target) VALUES (?,?,?,?)", [room.id, room.round_num, name, target]);
      saveDb();
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Blank Guess ======
  app.post("/api/werewolf/rooms/:code/guess", async (req, res) => {
    try {
      await ensureTables();
      const { name, guess_wolf, guess_civilian } = req.body || {};
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      const player = dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, name]);
      if (!player || player.role !== "blank") return res.status(403).json({ ok: false, message: "仅白板可猜词" });
      if (!player.alive) return res.status(403).json({ ok: false, message: "已死亡无法猜词" });
      const GUESS_PHASES = ["discussion", "voting", "voting2", "endgame", "blank_guess"];
      if (!GUESS_PHASES.includes(room.phase)) return res.status(403).json({ ok: false, message: "当前阶段无法猜词" });
      if (room.phase === "blank_guess" && room.pending_blank_name && room.pending_blank_name !== name) return res.status(403).json({ ok: false, message: "等待指定白板猜词" });
      if (!guess_wolf || !guess_civilian) return res.status(400).json({ ok: false, message: "请填写两个词" });
      const correct = guess_wolf.trim() === room.wolf_word && guess_civilian.trim() === room.civilian_word;
      if (correct) {
        dbRun("UPDATE ww_rooms SET phase='finished',winner='blank',pending_blank_name='' WHERE id=?", [room.id]);
        saveDb();
        return res.json({ ok: true, correct: true, result: "blank_win" });
      }
      dbRun("UPDATE ww_players SET alive=0 WHERE id=?", [player.id]);
      dbRun("UPDATE ww_rooms SET phase='finished',winner='civilian',pending_blank_name='' WHERE id=?", [room.id]);
      saveDb();
      res.json({ ok: true, correct: false, result: "civilian_win" });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  // ====== Advance Phase ======
  app.post("/api/werewolf/rooms/:code/advance-phase", async (req, res) => {
    try {
      await ensureTables();
      const db = await getDb();
      const room = dbGet("SELECT * FROM ww_rooms WHERE code = ?", [req.params.code]);
      if (!room) return res.status(404).json({ ok: false, message: "房间不存在" });
      if (["finished", "waiting", "setup"].includes(room.phase)) return res.status(400).json({ ok: false, message: "当前阶段无法推进" });
      const startedMs = room.phase_started_at ? new Date(room.phase_started_at).getTime() : 0;
      const durationMs = room.phase_duration || 0;
      if (startedMs > 0 && startedMs + durationMs - Date.now() > 0) return res.status(409).json({ ok: false, message: "阶段未结束" });
      const phaseKey = (room.phase || "") + "|" + (room.phase_started_at || "");
      const consumed = consumedPhaseKeys.get(room.id) || [];
      if (consumed.includes(phaseKey)) return res.status(409).json({ ok: false, message: "该阶段已推进" });
      consumed.push(phaseKey);
      if (consumed.length > 8) consumed.shift();
      consumedPhaseKeys.set(room.id, consumed);
      await handlePhaseAdvance(room, db);
      saveDb();
      res.json({ ok: true });
    } catch (e) { console.error(e); res.status(500).json({ ok: false, message: "服务器错误" }); }
  });

  console.log("[Werewolf v2] Routes ready");
}

// ====== Phase Management ======
function parseSpeakOrder(room) {
  try { return JSON.parse(room.speak_order_json || "[]"); } catch (e) { return []; }
}

function buildSpeakOrder(room, db) {
  const players = dbAll("SELECT name, role FROM ww_players WHERE room_id=? AND alive=1 ORDER BY id", [room.id]);
  const shuffled = players.map(p => p.name).sort(() => Math.random() - 0.5);
  const firstBlank = shuffled.findIndex(n => players.find(p => p.name === n)?.role === "blank");
  const firstNonBlank = shuffled.findIndex(n => players.find(p => p.name === n)?.role !== "blank");
  if (firstBlank === 0 && firstNonBlank > 0) {
    [shuffled[0], shuffled[firstNonBlank]] = [shuffled[firstNonBlank], shuffled[0]];
  }
  return shuffled;
}

function firstAliveInOrder(order, players) {
  const alive = new Set(players.filter(p => p.alive).map(p => p.name));
  return order.find(n => alive.has(n)) || players.find(p => p.alive)?.name || "";
}

function prepareDiscussionSpeakers(room, db) {
  const players = dbAll("SELECT * FROM ww_players WHERE room_id=?", [room.id]);
  let order = parseSpeakOrder(room);
  if (!Array.isArray(order) || order.length === 0) {
    order = buildSpeakOrder(room, db);
    dbRun("UPDATE ww_rooms SET speak_order_json=? WHERE id=?", [JSON.stringify(order), room.id]);
  }
  const current = firstAliveInOrder(order, players);
  dbRun("UPDATE ww_rooms SET current_speaker=?,speak_round=1 WHERE id=?", [current, room.id]);
  return current;
}

async function handlePhaseAdvance(room, db) {
  if (room.phase === "discussion") {
    dbRun("UPDATE ww_rooms SET phase='voting',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);
  } else if (room.phase === "voting") {
    await resolveVoting(room, db, 1);
  } else if (room.phase === "voting2") {
    await resolveVoting(room, db, 2);
  } else if (room.phase === "night" || room.phase === "endgame") {
    await resolveNight(room, db);
  } else if (room.phase === "blank_guess") {
    const pendingName = room.pending_blank_name;
    const pending = pendingName ? dbGet("SELECT * FROM ww_players WHERE room_id=? AND name=?", [room.id, pendingName]) : null;
    if (pending) dbRun("UPDATE ww_players SET alive=0 WHERE id=?", [pending.id]);
    dbRun("UPDATE ww_rooms SET phase='finished',winner='civilian',pending_blank_name='' WHERE id=?", [room.id]);
  }
}

async function resolveVoting(room, db) {
  const votes = dbAll("SELECT target,COUNT(*) as cnt FROM ww_votes WHERE room_id=? AND round_num=? GROUP BY target ORDER BY cnt DESC", [room.id, room.round_num]);
  if (votes.length === 0) {
    if (room.phase === "voting") {
      dbRun("DELETE FROM ww_votes WHERE room_id=? AND round_num=?", [room.id, room.round_num]);
      dbRun("UPDATE ww_rooms SET phase='voting2',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);
    } else {
      dbRun("UPDATE ww_rooms SET phase='night',phase_started_at=?,phase_duration=30000 WHERE id=?", [new Date().toISOString(), room.id]);
    }
    return;
  }
  const maxVotes = votes[0].cnt;
  const topTargets = votes.filter(v => v.cnt === maxVotes).map(v => v.target);
  if (topTargets.length === 1) {
    const voted = dbGet("SELECT role FROM ww_players WHERE room_id=? AND name=?", [room.id, topTargets[0]]);
    if (voted?.role === "blank") {
      dbRun("UPDATE ww_rooms SET phase='blank_guess',phase_started_at=?,phase_duration=60000,pending_blank_name=? WHERE id=?", [new Date().toISOString(), topTargets[0], room.id]);
      return;
    }
    dbRun("UPDATE ww_players SET alive=0 WHERE room_id=? AND name=?", [room.id, topTargets[0]]);
    if (checkWinCondition(room, db)) return;
    dbRun("UPDATE ww_rooms SET phase='night',phase_started_at=?,phase_duration=30000 WHERE id=?", [new Date().toISOString(), room.id]);
  } else {
    if (room.phase === "voting") {
      dbRun("DELETE FROM ww_votes WHERE room_id=? AND round_num=?", [room.id, room.round_num]);
      dbRun("UPDATE ww_rooms SET phase='voting2',phase_started_at=?,phase_duration=60000 WHERE id=?", [new Date().toISOString(), room.id]);
    } else {
      dbRun("UPDATE ww_rooms SET phase='night',phase_started_at=?,phase_duration=30000 WHERE id=?", [new Date().toISOString(), room.id]);
    }
  }
}

async function resolveNight(room, db) {
  const actions = dbAll("SELECT actor,target FROM ww_night_actions WHERE room_id=? AND round_num=?", [room.id, room.round_num]);
  const players = dbAll("SELECT * FROM ww_players WHERE room_id=?", [room.id]);
  const wolfNames = players.filter(p => p.role === "wolf" && p.alive).map(p => p.name);
  const isEndgame = room.phase === "endgame";
  if (isEndgame) {
    for (const a of actions) {
      const actor = players.find(p => p.name === a.actor);
      const target = players.find(p => p.name === a.target);
      if (actor && actor.alive && actor.role === "angel" && target && target.role === "blank") {
        dbRun("UPDATE ww_rooms SET phase='blank_guess',phase_started_at=?,phase_duration=60000,pending_blank_name=? WHERE id=?", [new Date().toISOString(), a.target, room.id]);
        return;
      }
    }
  }
  const deadSet = new Set();
  for (const a of actions) {
    const actor = players.find(p => p.name === a.actor);
    if (!actor || !actor.alive) continue;
    if (isEndgame && actor.role === "angel") { deadSet.add(a.target); continue; }
    if (actor.role === "wolf") { deadSet.add(a.target); }
    else { deadSet.add(a.actor); }
  }
  for (const name of deadSet) dbRun("UPDATE ww_players SET alive=0 WHERE room_id=? AND name=?", [room.id, name]);
  if (checkWinCondition(room, db)) return;
  const nextRound = (room.round_num || 0) + 1;
  if (isEndgame) {
    dbRun("UPDATE ww_rooms SET phase_started_at=?,phase_duration=30000,round_num=? WHERE id=?", [new Date().toISOString(), nextRound, room.id]);
  } else {
    prepareDiscussionSpeakers(room, db);
    dbRun("UPDATE ww_rooms SET phase='discussion',phase_started_at=?,phase_duration=180000,round_num=? WHERE id=?", [new Date().toISOString(), nextRound, room.id]);
  }
}

function checkWinCondition(room, db) {
  const players = dbAll("SELECT * FROM ww_players WHERE room_id=?", [room.id]);
  const alive = players.filter(p => p.alive);
  const aliveW = alive.filter(p => p.role === "wolf");
  const aliveCA = alive.filter(p => p.role === "civilian" || p.role === "angel");
  const aliveB = alive.filter(p => p.role === "blank");
  if (alive.length <= 3 && aliveB.length > 0) { dbRun("UPDATE ww_rooms SET phase='finished',winner='blank' WHERE id=?", [room.id]); return true; }
  if (room.phase === "endgame" && alive.length <= 3 && aliveB.length === 0) { dbRun("UPDATE ww_rooms SET phase='finished',winner='civilian' WHERE id=?", [room.id]); return true; }
  if (aliveW.length > 0 && aliveW.length >= aliveCA.length) { dbRun("UPDATE ww_rooms SET phase='finished',winner='wolf' WHERE id=?", [room.id]); return true; }
  if (aliveW.length === 0 && room.wolf_count > 0) {
    if (room.angel_count > 0 && alive.some(p => p.role === "angel")) {
      dbRun("UPDATE ww_rooms SET phase='endgame',phase_started_at=?,phase_duration=30000 WHERE id=?", [new Date().toISOString(), room.id]);
      return true;
    } else { dbRun("UPDATE ww_rooms SET phase='finished',winner='civilian' WHERE id=?", [room.id]); return true; }
  }
  return false;
}
