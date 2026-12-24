-- Add configurable phase durations for Ito rooms (seconds)
ALTER TABLE ito_rooms ADD COLUMN submit_duration INTEGER DEFAULT 90;
ALTER TABLE ito_rooms ADD COLUMN action_duration INTEGER DEFAULT 120;
