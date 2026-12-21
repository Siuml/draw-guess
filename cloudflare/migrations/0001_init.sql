-- Draw-Guess D1 initial schema (aligned with server.js, werewolf-routes.js, schema.sql, and anime-routes.js)

-- ====== Draw Lots tables ======
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT DEFAULT '',
  host_name TEXT NOT NULL,
  column_index INTEGER DEFAULT 0,
  column_name TEXT DEFAULT '',
  admin_password TEXT DEFAULT '',
  reset_round_num INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES rooms(id),
  text TEXT NOT NULL,
  used INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES rooms(id),
  name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES rooms(id),
  material_text TEXT NOT NULL,
  blank_member TEXT NOT NULL,
  results_json TEXT NOT NULL,
  round_num INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_materials_room_used ON materials(room_id, used);
CREATE INDEX IF NOT EXISTS idx_members_room ON members(room_id);
CREATE INDEX IF NOT EXISTS idx_rounds_room ON rounds(room_id, round_num);

-- ====== Werewolf v2 tables ======
CREATE TABLE IF NOT EXISTS ww_rooms (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT DEFAULT '',
  host_name TEXT NOT NULL,
  wolf_count INTEGER DEFAULT 1,
  civilian_count INTEGER DEFAULT 2,
  angel_count INTEGER DEFAULT 1,
  blank_count INTEGER DEFAULT 1,
  wolf_word TEXT DEFAULT '',
  civilian_word TEXT DEFAULT '',
  civilian_hint TEXT DEFAULT '',
  blank_hint TEXT DEFAULT '',
  pending_blank_name TEXT DEFAULT '',
  speak_order_json TEXT DEFAULT '',
  current_speaker TEXT DEFAULT '',
  speak_round INTEGER DEFAULT 0,
  phase TEXT DEFAULT 'waiting',
  phase_started_at TEXT,
  phase_duration INTEGER DEFAULT 0,
  round_num INTEGER DEFAULT 0,
  winner TEXT,
  last_consumed_phase_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ww_players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES ww_rooms(id),
  name TEXT NOT NULL,
  role TEXT,
  alive INTEGER DEFAULT 1,
  is_host INTEGER DEFAULT 0,
  can_see_roles INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ww_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES ww_rooms(id),
  round_num INTEGER,
  voter TEXT,
  target TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ww_night_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT REFERENCES ww_rooms(id),
  round_num INTEGER,
  actor TEXT,
  target TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ww_players_room ON ww_players(room_id);
CREATE INDEX IF NOT EXISTS idx_ww_votes_room_round ON ww_votes(room_id, round_num);
CREATE INDEX IF NOT EXISTS idx_ww_night_actions_room_round ON ww_night_actions(room_id, round_num);

-- ====== Auth users table (migrated from MySQL schema.sql) ======
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ====== Anime characters table (replaces anime_characters.json) ======
CREATE TABLE IF NOT EXISTS anime_characters (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  name_cn TEXT DEFAULT '',
  name_jp TEXT DEFAULT '',
  image TEXT DEFAULT '',
  anime TEXT DEFAULT '',
  anime_jp TEXT DEFAULT '',
  anime_en TEXT DEFAULT '',
  favourites INTEGER DEFAULT 0,
  source TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS anime_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);
