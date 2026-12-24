-- Add selectable theme pack column for Ito rooms
ALTER TABLE ito_rooms ADD COLUMN theme_pack TEXT DEFAULT 'anime';
