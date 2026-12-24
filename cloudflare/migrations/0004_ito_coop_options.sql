-- Optional Mode 1 (coop) individual ranking rules
ALTER TABLE ito_rooms ADD COLUMN use_deviation_rank INTEGER DEFAULT 0;
ALTER TABLE ito_rooms ADD COLUMN use_guess_bonus INTEGER DEFAULT 0;
ALTER TABLE ito_players ADD COLUMN total_deviation INTEGER DEFAULT 0;
ALTER TABLE ito_players ADD COLUMN guess_bonus_score INTEGER DEFAULT 0;
ALTER TABLE ito_cards ADD COLUMN guess_target TEXT DEFAULT '';
