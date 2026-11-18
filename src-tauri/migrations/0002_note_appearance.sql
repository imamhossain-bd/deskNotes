-- Add per-note appearance controls (opacity & font size)
ALTER TABLE notes ADD COLUMN opacity INTEGER NOT NULL DEFAULT 100;
ALTER TABLE notes ADD COLUMN font_size INTEGER NOT NULL DEFAULT 13;
