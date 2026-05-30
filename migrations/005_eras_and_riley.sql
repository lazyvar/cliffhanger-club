-- Member "eras" + reader eligibility, Riley, three Pre-Erik books, Riley's pick,
-- and permanent archival of the finished 2026 ballot.
-- Apply with:
--   wrangler d1 execute book-club-db --local --file=./migrations/005_eras_and_riley.sql
--   wrangler d1 execute book-club-db         --file=./migrations/005_eras_and_riley.sql
-- NOTE: This migration is ADDITIVE. It must never delete ballot_answers,
-- ballot_submissions, or book_ratings — the 2026 Wrapped data is preserved.

CREATE TABLE IF NOT EXISTS eras (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ordinal INTEGER NOT NULL UNIQUE
);

INSERT OR IGNORE INTO eras (id, name, ordinal) VALUES
  (1, 'Pre-Erik Era', 1),
  (2, 'Pre-Riley Era', 2),
  (3, 'Current Era', 3);

ALTER TABLE users ADD COLUMN era_joined INTEGER;
ALTER TABLE books ADD COLUMN era_id INTEGER REFERENCES eras(id);

UPDATE users SET era_joined = 2 WHERE username = 'erik';
UPDATE users SET era_joined = 1 WHERE username = 'mack';
UPDATE users SET era_joined = 1 WHERE username = 'haydn';
UPDATE users SET era_joined = 1 WHERE username = 'will';

-- All 12 existing books are the Pre-Riley Era.
UPDATE books SET era_id = 2 WHERE era_id IS NULL;

INSERT INTO users (id, username, password_hash, display_name, avatar_url, era_joined) VALUES
  (5, 'riley', '40733e204dada308aaee92b09216251e526e217330682849d3a2c49ed344d4d1', 'Riley', '/images/riley.png', 3);

-- Pre-Erik Era books (read before Erik joined): haydn=3, mack=2, will=4.
-- read_date stays NULL so they are NOT eligible for the 2026 Wrapped.
INSERT INTO books (id, title, author, cover_url, added_by, status, read_date, year_published, era_id) VALUES
  (13, 'The Way of Kings',  'Brandon Sanderson', '/images/covers/the-way-of-kings.jpg',  3, 'completed', NULL, 2010, 1),
  (14, 'Glorious Exploits', 'Ferdia Lennon',     '/images/covers/glorious-exploits.jpg', 2, 'completed', NULL, 2024, 1),
  (15, 'Fahrenheit 451',    'Ray Bradbury',      '/images/covers/fahrenheit-451.jpg',    4, 'completed', NULL, 1953, 1);

-- Riley's upcoming pick — Current Era, upcoming so excluded from Wrapped.
INSERT INTO books (id, title, author, cover_url, added_by, status, read_date, year_published, era_id) VALUES
  (16, 'Lightbreakers: A Novel', 'Aja Gabel', '/images/covers/lightbreakers.jpg', 5, 'upcoming', NULL, 2025, 3);

-- Permanently close + archive the finished 2026 ballot (reveal stays unlocked).
INSERT INTO settings (key, value) VALUES ('ballot_open', 'false')
  ON CONFLICT(key) DO UPDATE SET value = 'false';
INSERT INTO settings (key, value) VALUES ('ballot_locked', 'true')
  ON CONFLICT(key) DO UPDATE SET value = 'true';
