-- Wrapped redesign migration (production-safe).
-- Preserves users, books (with new column + backfill), sessions.
-- Drops old questions/answers tables.
-- Adds book_ratings + ballot_* tables.
-- Replaces wrapped_visible setting with wrapped_year/ballot_open/reveal_unlocked.

-- 1. Drop old wrapped tables.
DROP TABLE IF EXISTS answers;
DROP TABLE IF EXISTS questions;

-- 2. Add year_published column to books.
ALTER TABLE books ADD COLUMN year_published INTEGER;

-- 3. Backfill read_date and year_published on existing books (IDs match seed order).
UPDATE books SET read_date='2024-01-15', year_published=2017 WHERE id=1;
UPDATE books SET read_date='2024-02-15', year_published=2002 WHERE id=2;
UPDATE books SET read_date='2024-03-15', year_published=2016 WHERE id=3;
UPDATE books SET read_date='2024-04-15', year_published=1961 WHERE id=4;
UPDATE books SET read_date='2024-05-15', year_published=1864 WHERE id=5;
UPDATE books SET read_date='2024-06-15', year_published=2000 WHERE id=6;
UPDATE books SET read_date='2024-07-15', year_published=2005 WHERE id=7;
UPDATE books SET read_date='2024-08-15', year_published=1979 WHERE id=8;
UPDATE books SET read_date='2024-09-15', year_published=1847 WHERE id=9;
UPDATE books SET read_date='2024-10-15', year_published=2021 WHERE id=10;

-- 4. Create new tables.
CREATE TABLE book_ratings (
  id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE(book_id, user_id)
);

CREATE TABLE ballot_questions (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  position INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('book_pick','member_pick','short_text')),
  emoji TEXT,
  title TEXT NOT NULL,
  hint TEXT,
  UNIQUE(year, position)
);

CREATE TABLE ballot_answers (
  id INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  book_id INTEGER,
  target_user_id INTEGER,
  text_value TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(question_id, user_id),
  CHECK ((book_id IS NOT NULL) + (target_user_id IS NOT NULL) + (text_value IS NOT NULL) = 1),
  FOREIGN KEY (question_id) REFERENCES ballot_questions(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (book_id) REFERENCES books(id),
  FOREIGN KEY (target_user_id) REFERENCES users(id)
);

CREATE TABLE ballot_submissions (
  user_id INTEGER NOT NULL,
  year INTEGER NOT NULL,
  submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, year),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 5. Update settings: remove old wrapped_visible, add new keys.
DELETE FROM settings WHERE key='wrapped_visible';
INSERT INTO settings (key, value) VALUES ('wrapped_year', '2024');
INSERT INTO settings (key, value) VALUES ('ballot_open', 'false');
INSERT INTO settings (key, value) VALUES ('reveal_unlocked', 'false');

-- 6. Seed 2024 ballot questions.
INSERT INTO ballot_questions (year, position, question_type, emoji, title, hint) VALUES
  (2024, 1, 'book_pick',   '📖', 'Favorite book of the year',     'pick the one you loved most'),
  (2024, 2, 'book_pick',   '💬', 'Best discussion',                'the one that lit up the meetup'),
  (2024, 3, 'book_pick',   '🪨', 'Hardest read',                   'the slog'),
  (2024, 4, 'book_pick',   '😲', 'Most surprising',                'expected one thing, got another'),
  (2024, 5, 'book_pick',   '♻️', 'Most likely to reread',         'you''d open it again tomorrow'),
  (2024, 6, 'book_pick',   '😂', 'Funniest',                       'made you laugh out loud'),
  (2024, 7, 'book_pick',   '🎬', 'Best ending',                    'stuck the landing'),
  (2024, 8, 'book_pick',   '🧑', 'Best protagonist',               'main character you''d want to hang out with'),
  (2024, 9, 'book_pick',   '😈', 'Best villain or antagonist',     'character you loved to hate'),
  (2024, 10, 'member_pick', '🏆', 'Best book pick of the year',     'who chose the book that won the room'),
  (2024, 11, 'member_pick', '🔥', 'Hottest take of the year',       'who had the spiciest opinion'),
  (2024, 12, 'short_text',  '✍️', 'Best line or quote',             'one sentence from this year''s reading'),
  (2024, 13, 'short_text',  '📝', 'Word of the year',               'one word that captures your reading year');
