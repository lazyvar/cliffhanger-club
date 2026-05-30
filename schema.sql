-- Users table
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/avatars/default.jpg',
  era_joined INTEGER
);

-- Reading eras (membership periods). ordinal 1 = oldest.
CREATE TABLE eras (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ordinal INTEGER NOT NULL UNIQUE
);

-- Sessions table
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Settings table (admin controls)
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Books table
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  cover_url TEXT,
  added_by INTEGER,
  read_date TEXT,
  year_published INTEGER,
  status TEXT DEFAULT 'upcoming', -- upcoming, reading, completed
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  era_id INTEGER REFERENCES eras(id),
  FOREIGN KEY (added_by) REFERENCES users(id)
);

-- Book ratings (one per user per book, 1-5)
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

-- Ballot questions, scoped by year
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

-- Ballot answers — exactly one of (book_id, target_user_id, text_value) is set,
-- depending on the referenced question's question_type.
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

-- Ballot submission marker (locks editing once submitted)
CREATE TABLE ballot_submissions (
  user_id INTEGER NOT NULL,
  year INTEGER NOT NULL,
  submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, year),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Initial settings
INSERT INTO settings (key, value) VALUES ('ballot_open', 'false');
INSERT INTO settings (key, value) VALUES ('reveal_unlocked', 'false');
INSERT INTO settings (key, value) VALUES ('ballot_locked', 'true');
