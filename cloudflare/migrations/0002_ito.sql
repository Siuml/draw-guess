-- Ito Anime Online (命悬一线 · 二次元线) D1 schema

CREATE TABLE IF NOT EXISTS ito_rooms (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT DEFAULT '',
  host_name TEXT NOT NULL,
  mode TEXT DEFAULT 'coop',          -- 'coop' (蛛丝) | 'pair' (红线)
  scoring TEXT DEFAULT 'party',      -- 'party' (团建积分不淘汰) | 'classic' (3血闯关)
  round_num INTEGER DEFAULT 0,
  max_rounds INTEGER DEFAULT 3,
  lives INTEGER DEFAULT 3,
  phase TEXT DEFAULT 'waiting',      -- 'waiting' | 'submitting' | 'ordering' | 'pairing' | 'reveal' | 'finished'
  theme_id TEXT DEFAULT '',
  theme_category TEXT DEFAULT '',
  theme_text TEXT DEFAULT '',
  theme_low_hint TEXT DEFAULT '',
  theme_high_hint TEXT DEFAULT '',
  order_json TEXT DEFAULT '[]',      -- ordering track card IDs (coop mode)
  phase_started_at TEXT,
  phase_duration INTEGER DEFAULT 0,  -- seconds
  last_summary_json TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ito_players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES ito_rooms(id),
  name TEXT NOT NULL,
  is_host INTEGER DEFAULT 0,
  score INTEGER DEFAULT 0,
  joined_at TEXT DEFAULT (datetime('now')),
  UNIQUE(room_id, name)
);

CREATE TABLE IF NOT EXISTS ito_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES ito_rooms(id),
  round_num INTEGER NOT NULL,
  player_name TEXT NOT NULL,
  card_number INTEGER NOT NULL,
  clue_text TEXT DEFAULT '',
  anime_char_id INTEGER,
  anime_char_name TEXT DEFAULT '',
  anime_char_image TEXT DEFAULT '',
  anime_title TEXT DEFAULT '',
  submitted_at TEXT,
  UNIQUE(room_id, round_num, player_name)
);

CREATE TABLE IF NOT EXISTS ito_pairs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES ito_rooms(id),
  round_num INTEGER NOT NULL,
  from_player TEXT NOT NULL,
  to_player TEXT NOT NULL,
  status TEXT DEFAULT 'pending',     -- 'pending' | 'accepted' | 'rejected'
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ito_round_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL REFERENCES ito_rooms(id),
  round_num INTEGER NOT NULL,
  theme_text TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ito_players_room ON ito_players(room_id);
CREATE INDEX IF NOT EXISTS idx_ito_cards_room_round ON ito_cards(room_id, round_num);
CREATE INDEX IF NOT EXISTS idx_ito_pairs_room_round ON ito_pairs(room_id, round_num);
CREATE INDEX IF NOT EXISTS idx_ito_results_room ON ito_round_results(room_id, round_num);
