# Cliffhanger Club Wrapped Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the existing /wrapped feature with a year-end superlatives ballot (mobile, 13 questions + 10 book ratings) and a desktop presenter-driven slide deck reveal (~20 slides, parchment aesthetic).

**Architecture:** Cloudflare Worker + Hono + D1 (SQLite). Server-rendered HTML pages (no client framework). Wrapped-specific DB queries live in a new `src/db-wrapped.ts`. Wrapped-specific pages live under `src/pages/wrapped/`. Wrapped-specific styles live in a new `src/styles-wrapped.ts` and are appended to the existing `styles` export. The presentation runs entirely from a single HTML page with all slides pre-rendered into the DOM; a small inline `<script>` handles slide navigation (keyboard + click).

**Tech Stack:** TypeScript, Hono 4.x, Cloudflare Workers, D1, Wrangler. No test framework exists in this repo — verification for each task is manual via `npm run dev` (local Wrangler dev server at `http://localhost:8787`) and direct SQL via `wrangler d1 execute book-club-db --local --command "..."`. TypeScript correctness is verified with `npx tsc --noEmit`.

**Reference:** Full design spec at `docs/superpowers/specs/2026-05-20-wrapped-redesign-design.md`. Read it before starting any task — every design decision is documented there.

---

## File Map

**Create:**
- `src/db-wrapped.ts` — All new ballot/reveal DB queries.
- `src/pages/wrapped/ballot.ts` — Mobile ballot question and rating screens.
- `src/pages/wrapped/ballot-misc.ts` — Small ballot pages (closed, submitted, mobile-notice).
- `src/pages/wrapped/presentation.ts` — Desktop reveal slide deck.
- `src/styles-wrapped.ts` — All CSS for ballot + presentation.

**Modify:**
- `schema.sql` — Drop old tables, add new tables and columns.
- `seed.sql` — Backfill `read_date`/`year_published`, seed `ballot_questions` for 2024.
- `src/db.ts` — Remove dead functions tied to old questions/answers.
- `src/index.ts` — Replace `/wrapped*` routes; add `/wrapped/ballot*` and `/admin/wrapped*`.
- `src/styles.ts` — Append wrapped styles via re-export.
- `src/pages/admin.ts` — Replace single toggle with year/ballot/reveal controls + submission status.
- `src/pages/dashboard.ts` — Update CTA link from `/wrapped/questions` to `/wrapped/ballot`.

**Delete:**
- `src/pages/wrapped.ts` — Replaced by `src/pages/wrapped/presentation.ts` and `ballot-misc.ts`.
- `src/pages/questions.ts` — Replaced by `src/pages/wrapped/ballot.ts`.

---

## Conventions for every task

- **Commit at the end of every task.** Use a `feat:`, `chore:`, or `refactor:` prefix matching the work.
- **Run `npx tsc --noEmit` before committing.** If it errors, fix the errors first.
- **Never `git add -A`.** Add files by name.
- **Wrangler dev server (`npm run dev`) defaults to port 8787.** If a step says "browse to /foo", that means `http://localhost:8787/foo`.
- **DB queries against local D1:** `wrangler d1 execute book-club-db --local --command "SELECT ..."`
- **Re-initialize local DB after schema changes:** `npm run db:init` (idempotent — drops and recreates).

---

## Task 1: Schema migration

**Files:**
- Modify: `schema.sql`

- [ ] **Step 1: Write the new schema**

Replace the entire contents of `schema.sql` with the following. The order matters — drop dependent tables first, create users/sessions first, then everything referencing them.

```sql
-- Users table
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/avatars/default.jpg'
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

-- Books table (now with year_published)
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  cover_url TEXT,
  added_by INTEGER,
  read_date TEXT,
  year_published INTEGER,
  status TEXT DEFAULT 'upcoming',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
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

-- Ballot answers
CREATE TABLE ballot_answers (
  id INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  book_id INTEGER,
  target_user_id INTEGER,
  text_value TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(question_id, user_id),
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
INSERT INTO settings (key, value) VALUES ('wrapped_year', '2024');
INSERT INTO settings (key, value) VALUES ('ballot_open', 'false');
INSERT INTO settings (key, value) VALUES ('reveal_unlocked', 'false');
```

- [ ] **Step 2: Verify the file parses by re-initializing**

Run: `npm run db:init`

Expected: "🌀 Executing on local database" plus rows-changed messages. No errors.

- [ ] **Step 3: Verify the new tables exist**

Run: `wrangler d1 execute book-club-db --local --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"`

Expected output includes: `ballot_answers`, `ballot_questions`, `ballot_submissions`, `book_ratings`, `books`, `sessions`, `settings`, `users`. Should NOT include `questions` or `answers`.

- [ ] **Step 4: Verify settings are seeded**

Run: `wrangler d1 execute book-club-db --local --command "SELECT key, value FROM settings ORDER BY key;"`

Expected: `ballot_open=false`, `reveal_unlocked=false`, `wrapped_year=2024`. (No more `wrapped_visible`.)

- [ ] **Step 5: Commit**

```bash
git add schema.sql
git commit -m "feat: schema for wrapped redesign (ballot tables + book year_published)"
```

---

## Task 2: Seed data update

**Files:**
- Modify: `seed.sql`

- [ ] **Step 1: Update seed.sql with backfilled book dates and ballot questions**

Replace the entire contents of `seed.sql` with:

```sql
-- Seed users with pre-hashed passwords
-- Passwords are hashed using SHA-256 with "username:password" format
-- Password = username for each user

INSERT INTO users (username, password_hash, display_name, avatar_url) VALUES
  ('erik', '1576be387e9e677a351b6089e999e439b8be179d5d22f2bc8619bdcf76fe5b6b', 'Erik', '/images/erik.png'),
  ('mack', '7241bebc5cb5555ef630f68eb793854fda93fda31bdab917bfdbe960346654d7', 'Mack', '/images/mack.png'),
  ('haydn', 'a321d8ba77107e7e0f497ab25cb18bc776b2166574836a94928b03507e76cb6d', 'Haydn', '/images/haydn.png'),
  ('will', '708268c0d22e960bc42096f3113b12481643c7d4feaab54c6858f378af762e5c', 'Will', '/images/will.png');

-- Books (added_by: erik=1, mack=2, haydn=3, will=4)
-- read_date and year_published populated for 2024 wrapped eligibility
INSERT INTO books (title, author, added_by, status, read_date, year_published) VALUES
  ('We Were Eight Years in Power', 'Ta-Nehisi Coates', 3, 'completed', '2024-01-15', 2017),
  ('Lamb', 'Christopher Moore', 1, 'completed', '2024-02-15', 2002),
  ('The Fisherman', 'John Langan', 4, 'completed', '2024-03-15', 2016),
  ('Solaris', 'Stanisław Lem', 2, 'completed', '2024-04-15', 1961),
  ('Notes from Underground', 'Fyodor Dostoevsky', 3, 'completed', '2024-05-15', 1864),
  ('Kitchen Confidential', 'Anthony Bourdain', 1, 'completed', '2024-06-15', 2000),
  ('The Brief and Frightening Reign of Phil', 'George Saunders', 4, 'completed', '2024-07-15', 2005),
  ('If on a Winter''s Night a Traveler', 'Italo Calvino', 2, 'completed', '2024-08-15', 1979),
  ('Wuthering Heights', 'Emily Brontë', 3, 'completed', '2024-09-15', 1847),
  ('There Is No Antimemetics Division', 'qntm', 1, 'completed', '2024-10-15', 2021),
  ('The Lathe of Heaven', 'Ursula K. Le Guin', 4, 'upcoming', NULL, 1971),
  ('Martyr!', 'Kaveh Akbar', 2, 'upcoming', NULL, 2024);

-- 2024 ballot questions in deck order
-- Positions 1-9 are book_pick, 10-11 member_pick, 12-13 short_text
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
```

- [ ] **Step 2: Re-initialize the DB with the new seed**

Run: `npm run db:init`

Expected: no errors.

- [ ] **Step 3: Verify eligible books (the year's pool) returns 10 rows**

Run:
```bash
wrangler d1 execute book-club-db --local --command "SELECT COUNT(*) AS n FROM books WHERE status='completed' AND read_date LIKE '2024-%';"
```

Expected: `n` column equals `10`.

- [ ] **Step 4: Verify ballot questions seeded in order**

Run:
```bash
wrangler d1 execute book-club-db --local --command "SELECT position, question_type, title FROM ballot_questions WHERE year=2024 ORDER BY position;"
```

Expected: 13 rows, position 1 = "Favorite book of the year" (book_pick), position 13 = "Word of the year" (short_text).

- [ ] **Step 5: Commit**

```bash
git add seed.sql
git commit -m "feat: seed 2024 ballot questions + backfill book read_date/year_published"
```

---

## Task 3: DB queries — settings + eligible books + members

**Files:**
- Create: `src/db-wrapped.ts`

- [ ] **Step 1: Create the file with settings/lookup helpers**

Create `src/db-wrapped.ts` with the following. These are the first wave of functions — later tasks add more to this same file.

```typescript
import { Member } from './db';

// ----- Setting keys -----

export const SETTING_WRAPPED_YEAR = 'wrapped_year';
export const SETTING_BALLOT_OPEN = 'ballot_open';
export const SETTING_REVEAL_UNLOCKED = 'reveal_unlocked';

// ----- Settings helpers -----

export async function getWrappedYear(db: D1Database): Promise<number> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_WRAPPED_YEAR).first<{ value: string }>();
  return row ? parseInt(row.value, 10) : new Date().getFullYear();
}

export async function setWrappedYear(db: D1Database, year: number): Promise<void> {
  await db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).bind(SETTING_WRAPPED_YEAR, String(year)).run();
}

export async function isBallotOpen(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_BALLOT_OPEN).first<{ value: string }>();
  return row?.value === 'true';
}

export async function setBallotOpen(db: D1Database, open: boolean): Promise<void> {
  await db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).bind(SETTING_BALLOT_OPEN, open ? 'true' : 'false').run();
}

export async function isRevealUnlocked(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_REVEAL_UNLOCKED).first<{ value: string }>();
  return row?.value === 'true';
}

export async function setRevealUnlocked(db: D1Database, unlocked: boolean): Promise<void> {
  await db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).bind(SETTING_REVEAL_UNLOCKED, unlocked ? 'true' : 'false').run();
}

// ----- Eligible books for a given year -----

export interface EligibleBook {
  id: number;
  title: string;
  author: string;
  cover_url: string | null;
  year_published: number | null;
}

export async function getEligibleBooks(db: D1Database, year: number): Promise<EligibleBook[]> {
  // Match read_date by year prefix (read_date is stored as 'YYYY-MM-DD').
  const result = await db.prepare(`
    SELECT id, title, author, cover_url, year_published
    FROM books
    WHERE status = 'completed' AND read_date LIKE ? || '-%'
    ORDER BY read_date ASC, id ASC
  `).bind(String(year)).all<EligibleBook>();
  return result.results ?? [];
}

// ----- Members (used to populate member_pick options) -----

export interface BallotMember extends Member {
  id: number;
}

export async function getAllBallotMembers(db: D1Database): Promise<BallotMember[]> {
  const result = await db.prepare(
    'SELECT id, username, display_name, avatar_url FROM users ORDER BY display_name'
  ).all<BallotMember>();
  return result.results ?? [];
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/db-wrapped.ts
git commit -m "feat: db-wrapped settings + eligible-books + members queries"
```

---

## Task 4: DB queries — ballot questions, answers, ratings, submissions

**Files:**
- Modify: `src/db-wrapped.ts`

- [ ] **Step 1: Append ballot Q/A/rating helpers to the same file**

Append the following to the end of `src/db-wrapped.ts`:

```typescript
// ----- Ballot questions -----

export interface BallotQuestion {
  id: number;
  year: number;
  position: number;
  question_type: 'book_pick' | 'member_pick' | 'short_text';
  emoji: string | null;
  title: string;
  hint: string | null;
}

export async function getBallotQuestions(db: D1Database, year: number): Promise<BallotQuestion[]> {
  const result = await db.prepare(
    'SELECT id, year, position, question_type, emoji, title, hint FROM ballot_questions WHERE year = ? ORDER BY position'
  ).bind(year).all<BallotQuestion>();
  return result.results ?? [];
}

// ----- Ballot answers (per-user) -----

export interface BallotAnswer {
  id: number;
  question_id: number;
  user_id: number;
  book_id: number | null;
  target_user_id: number | null;
  text_value: string | null;
}

export async function getUserBallotAnswers(db: D1Database, year: number, userId: number): Promise<BallotAnswer[]> {
  const result = await db.prepare(`
    SELECT a.id, a.question_id, a.user_id, a.book_id, a.target_user_id, a.text_value
    FROM ballot_answers a
    JOIN ballot_questions q ON q.id = a.question_id
    WHERE q.year = ? AND a.user_id = ?
  `).bind(year, userId).all<BallotAnswer>();
  return result.results ?? [];
}

export async function upsertBallotAnswer(
  db: D1Database,
  questionId: number,
  userId: number,
  payload: { book_id?: number | null; target_user_id?: number | null; text_value?: string | null }
): Promise<void> {
  await db.prepare(`
    INSERT INTO ballot_answers (question_id, user_id, book_id, target_user_id, text_value)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(question_id, user_id) DO UPDATE SET
      book_id = excluded.book_id,
      target_user_id = excluded.target_user_id,
      text_value = excluded.text_value,
      created_at = CURRENT_TIMESTAMP
  `).bind(
    questionId,
    userId,
    payload.book_id ?? null,
    payload.target_user_id ?? null,
    payload.text_value ?? null
  ).run();
}

// ----- Ratings (per-user-per-book for a given year) -----

export interface UserBookRating {
  book_id: number;
  rating: number;
}

export async function getUserRatingsForYear(db: D1Database, year: number, userId: number): Promise<UserBookRating[]> {
  const result = await db.prepare(`
    SELECT r.book_id, r.rating
    FROM book_ratings r
    JOIN books b ON b.id = r.book_id
    WHERE r.user_id = ? AND b.status = 'completed' AND b.read_date LIKE ? || '-%'
  `).bind(userId, String(year)).all<UserBookRating>();
  return result.results ?? [];
}

export async function setUserBookRating(db: D1Database, bookId: number, userId: number, rating: number): Promise<void> {
  await db.prepare(`
    INSERT INTO book_ratings (book_id, user_id, rating)
    VALUES (?, ?, ?)
    ON CONFLICT(book_id, user_id) DO UPDATE SET rating = excluded.rating, created_at = CURRENT_TIMESTAMP
  `).bind(bookId, userId, rating).run();
}

// ----- Submission marker -----

export async function hasSubmitted(db: D1Database, year: number, userId: number): Promise<boolean> {
  const row = await db.prepare(
    'SELECT 1 AS x FROM ballot_submissions WHERE year = ? AND user_id = ?'
  ).bind(year, userId).first<{ x: number }>();
  return !!row;
}

export async function recordSubmission(db: D1Database, year: number, userId: number): Promise<void> {
  await db.prepare(
    'INSERT OR IGNORE INTO ballot_submissions (year, user_id) VALUES (?, ?)'
  ).bind(year, userId).run();
}

export interface SubmissionStatus {
  user_id: number;
  username: string;
  display_name: string;
  avatar_url: string;
  submitted: boolean;
}

export async function getAllSubmissionStatus(db: D1Database, year: number): Promise<SubmissionStatus[]> {
  const result = await db.prepare(`
    SELECT u.id AS user_id, u.username, u.display_name, u.avatar_url,
           CASE WHEN s.user_id IS NULL THEN 0 ELSE 1 END AS submitted_int
    FROM users u
    LEFT JOIN ballot_submissions s ON s.user_id = u.id AND s.year = ?
    ORDER BY u.display_name
  `).bind(year).all<{ user_id: number; username: string; display_name: string; avatar_url: string; submitted_int: number }>();
  return (result.results ?? []).map(r => ({
    user_id: r.user_id,
    username: r.username,
    display_name: r.display_name,
    avatar_url: r.avatar_url,
    submitted: r.submitted_int === 1,
  }));
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/db-wrapped.ts
git commit -m "feat: db-wrapped ballot question/answer/rating/submission queries"
```

---

## Task 5: DB queries — reveal aggregation

**Files:**
- Modify: `src/db-wrapped.ts`

- [ ] **Step 1: Append reveal aggregation queries**

Append the following to the end of `src/db-wrapped.ts`:

```typescript
// ----- Reveal-time aggregation -----
// One row per (question_id, voter user). For book_pick the row's
// answer references a book; for member_pick a user; for short_text the text.

export interface AnswerWithVoter {
  question_id: number;
  question_position: number;
  question_type: 'book_pick' | 'member_pick' | 'short_text';
  question_emoji: string | null;
  question_title: string;
  voter_id: number;
  voter_username: string;
  voter_display_name: string;
  voter_avatar_url: string;
  book_id: number | null;
  book_title: string | null;
  book_author: string | null;
  book_cover_url: string | null;
  target_user_id: number | null;
  target_display_name: string | null;
  target_avatar_url: string | null;
  text_value: string | null;
}

export async function getAllAnswersForYear(db: D1Database, year: number): Promise<AnswerWithVoter[]> {
  const result = await db.prepare(`
    SELECT
      q.id AS question_id, q.position AS question_position, q.question_type,
      q.emoji AS question_emoji, q.title AS question_title,
      u.id AS voter_id, u.username AS voter_username,
      u.display_name AS voter_display_name, u.avatar_url AS voter_avatar_url,
      a.book_id,
      b.title AS book_title, b.author AS book_author, b.cover_url AS book_cover_url,
      a.target_user_id,
      tu.display_name AS target_display_name, tu.avatar_url AS target_avatar_url,
      a.text_value
    FROM ballot_answers a
    JOIN ballot_questions q ON q.id = a.question_id
    JOIN users u ON u.id = a.user_id
    LEFT JOIN books b ON b.id = a.book_id
    LEFT JOIN users tu ON tu.id = a.target_user_id
    WHERE q.year = ?
    ORDER BY q.position, u.display_name
  `).bind(year).all<AnswerWithVoter>();
  return result.results ?? [];
}

// ----- Leaderboard and Book of the Year -----

export interface BookLeaderboardEntry {
  book_id: number;
  title: string;
  author: string;
  cover_url: string | null;
  year_published: number | null;
  avg_rating: number;
  num_ratings: number;
  five_star_count: number;
  per_member: { user_id: number; display_name: string; rating: number }[];
}

export async function getRatingsLeaderboard(db: D1Database, year: number): Promise<BookLeaderboardEntry[]> {
  const ratingRows = await db.prepare(`
    SELECT b.id AS book_id, b.title, b.author, b.cover_url, b.year_published,
           r.user_id, u.display_name, r.rating
    FROM books b
    LEFT JOIN book_ratings r ON r.book_id = b.id
    LEFT JOIN users u ON u.id = r.user_id
    WHERE b.status = 'completed' AND b.read_date LIKE ? || '-%'
    ORDER BY b.id, u.display_name
  `).bind(String(year)).all<{
    book_id: number; title: string; author: string; cover_url: string | null;
    year_published: number | null; user_id: number | null; display_name: string | null; rating: number | null;
  }>();

  const byBook = new Map<number, BookLeaderboardEntry>();
  for (const row of ratingRows.results ?? []) {
    let entry = byBook.get(row.book_id);
    if (!entry) {
      entry = {
        book_id: row.book_id,
        title: row.title,
        author: row.author,
        cover_url: row.cover_url,
        year_published: row.year_published,
        avg_rating: 0,
        num_ratings: 0,
        five_star_count: 0,
        per_member: [],
      };
      byBook.set(row.book_id, entry);
    }
    if (row.rating !== null && row.user_id !== null && row.display_name !== null) {
      entry.per_member.push({ user_id: row.user_id, display_name: row.display_name, rating: row.rating });
      entry.num_ratings += 1;
      if (row.rating === 5) entry.five_star_count += 1;
    }
  }

  for (const entry of byBook.values()) {
    entry.avg_rating = entry.num_ratings > 0
      ? entry.per_member.reduce((s, m) => s + m.rating, 0) / entry.num_ratings
      : 0;
  }

  // Sort: avg desc, then five_star_count desc, then title asc.
  return Array.from(byBook.values()).sort((a, b) => {
    if (b.avg_rating !== a.avg_rating) return b.avg_rating - a.avg_rating;
    if (b.five_star_count !== a.five_star_count) return b.five_star_count - a.five_star_count;
    return a.title.localeCompare(b.title);
  });
}

// ----- Stat slide values -----

export interface WrappedStats {
  total_books: number;
  oldest_year: number | null;
  newest_year: number | null;
  distinct_authors: number;
}

export async function getWrappedStats(db: D1Database, year: number): Promise<WrappedStats> {
  const row = await db.prepare(`
    SELECT
      COUNT(*) AS total_books,
      MIN(year_published) AS oldest_year,
      MAX(year_published) AS newest_year,
      COUNT(DISTINCT author) AS distinct_authors
    FROM books
    WHERE status = 'completed' AND read_date LIKE ? || '-%'
  `).bind(String(year)).first<WrappedStats>();
  return row ?? { total_books: 0, oldest_year: null, newest_year: null, distinct_authors: 0 };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/db-wrapped.ts
git commit -m "feat: db-wrapped reveal aggregation, leaderboard, and stats"
```

---

## Task 6: Routes scaffold + remove old wrapped code

**Files:**
- Modify: `src/index.ts`
- Modify: `src/db.ts`
- Delete: `src/pages/wrapped.ts`
- Delete: `src/pages/questions.ts`

- [ ] **Step 1: Remove old wrapped functions from `src/db.ts`**

In `src/db.ts`, delete:
- `Question`, `Answer`, `AnswerWithUser` interfaces
- `getQuestions`, `getUserAnswers`, `saveAnswer`, `getAllAnswers`
- `isWrappedVisible`, `toggleWrappedVisibility`
- `getCompletionStatus`

Keep everything else (Member, Book*, ratings helpers, settings helpers).

- [ ] **Step 2: Delete the old page files**

```bash
git rm src/pages/wrapped.ts src/pages/questions.ts
```

- [ ] **Step 3: Replace `src/index.ts` route wiring**

In `src/index.ts`:

1. Remove these imports from the `./db` import block: `getQuestions`, `getUserAnswers`, `saveAnswer`, `getAllAnswers`, `isWrappedVisible`, `toggleWrappedVisibility`, `getCompletionStatus`.
2. Remove the imports for `questionsPage`, `wrappedPage`, `wrappedLockedPage`.
3. Remove these route handlers: `GET /wrapped/questions`, `POST /wrapped/questions`, `GET /wrapped`, `POST /admin/toggle-wrapped`.
4. Update the home `GET /` handler so it no longer calls `isWrappedVisible`. Change its `dashboardPage` call to pass `wrappedUnlocked` instead — but for this step pass `false` (the dashboard will be updated to use the new state in Task 12).
5. Update the admin `GET /admin` handler to remove the `wrappedVisible` and `completionStatus` arguments. The call should now be `return c.html(adminPage(user));` — matching the simpler signature in step 5 below.
6. Add a new placeholder route block at the end of the file (before `export default app`):

```typescript
// ----- Wrapped (placeholder; filled in by later tasks) -----

app.get('/wrapped', requireAuth(), (c) => c.text('TODO: presentation', 200));
app.get('/wrapped/ballot', requireAuth(), (c) => c.text('TODO: ballot', 200));
app.post('/wrapped/ballot/answer', requireAuth(), (c) => c.text('TODO', 200));
app.post('/wrapped/ballot/rating', requireAuth(), (c) => c.text('TODO', 200));
app.post('/wrapped/ballot/submit', requireAuth(), (c) => c.text('TODO', 200));
app.get('/admin/wrapped', requireAuth(), requireAdmin(), (c) => c.text('TODO: admin wrapped', 200));
app.post('/admin/wrapped/year', requireAuth(), requireAdmin(), (c) => c.text('TODO', 200));
app.post('/admin/wrapped/ballot-open', requireAuth(), requireAdmin(), (c) => c.text('TODO', 200));
app.post('/admin/wrapped/reveal', requireAuth(), requireAdmin(), (c) => c.text('TODO', 200));
```

7. Update `dashboardPage` call in `GET /` to pass `{ user, isAdmin, wrappedUnlocked: false }`. The real `wrappedUnlocked` value is wired in Task 12.

- [ ] **Step 4: Update `dashboardPage` to keep compile clean**

Open `src/pages/dashboard.ts`. Rename the `wrappedVisible` field in `DashboardProps` and its destructure to `wrappedUnlocked`. Don't redesign the dashboard here — Task 21 does that — just rename so the index.ts call site type-checks.

Concretely, change the top of `src/pages/dashboard.ts`:

```typescript
interface DashboardProps {
  user: User;
  isAdmin: boolean;
  wrappedUnlocked: boolean;
}

export function dashboardPage({ user, isAdmin, wrappedUnlocked }: DashboardProps): string {
```

…and change the one in-body reference from `wrappedVisible` to `wrappedUnlocked` (it appears in the badge expression for the "2024 Wrapped" feature card). Find the line containing `wrappedVisible ? '' : 'locked'` and replace both instances of `wrappedVisible` with `wrappedUnlocked`.

- [ ] **Step 5: Update `adminPage` signature**

Open `src/pages/admin.ts`. Change the signature to `export function adminPage(user: User): string` and remove the `wrappedVisible` and `completionStatus` arguments. Replace the body's "Wrapped Visibility" and "Member Progress" sections with a single `<p>` saying "Admin: see <a href="/admin/wrapped">Wrapped Admin</a>." We'll build that page in Task 12.

- [ ] **Step 6: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors. If you see any, they're typically dangling imports or a forgotten arg in dashboardPage/adminPage call sites — fix them.

- [ ] **Step 7: Verify routes respond**

Run `npm run dev` in one terminal. In another:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8787/wrapped/ballot
```

Expected: `302` (redirect to /login because we're not authed). That confirms the route exists.

Stop the dev server.

- [ ] **Step 8: Commit**

```bash
git add src/index.ts src/db.ts src/pages/admin.ts src/pages/dashboard.ts
git rm src/pages/wrapped.ts src/pages/questions.ts
git commit -m "refactor: remove old wrapped routes and stub new ones"
```

---

## Task 7: Wrapped styles file

**Files:**
- Create: `src/styles-wrapped.ts`
- Modify: `src/styles.ts`

- [ ] **Step 1: Create `src/styles-wrapped.ts` with all wrapped CSS**

```typescript
// All CSS specific to the Wrapped feature (ballot + presentation).
// Appended to the main stylesheet export.

export const wrappedStyles = `
/* ===================== Ballot (mobile) ===================== */

.ballot-shell {
  max-width: 480px;
  margin: 0 auto;
  padding: 24px 18px 96px;
  min-height: 100vh;
  box-sizing: border-box;
  font-family: Georgia, serif;
  color: var(--text);
  background: radial-gradient(ellipse at top, #f9f6ef 0%, #ebe3d2 100%);
}

.ballot-progress {
  height: 3px;
  background: rgba(91,70,54,0.15);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 22px;
}
.ballot-progress > div {
  background: var(--accent);
  height: 100%;
  transition: width 0.3s ease;
}

.ballot-qmeta {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.25em;
  color: var(--accent);
  font-style: italic;
}
.ballot-qtitle {
  font-size: 26px;
  margin: 8px 0 4px;
  font-weight: 400;
  font-style: italic;
  color: var(--primary);
  line-height: 1.2;
}
.ballot-qhint {
  font-size: 12px;
  color: var(--text-muted);
  font-style: italic;
  margin-bottom: 20px;
}

.ballot-options { display: flex; flex-direction: column; gap: 10px; }

.ballot-book-option,
.ballot-member-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(255,255,255,0.6);
  border-radius: 8px;
  border: 2px solid transparent;
  min-height: 56px;
  text-decoration: none;
  color: inherit;
}
.ballot-book-option.is-selected,
.ballot-member-option.is-selected {
  border-color: var(--accent);
  background: rgba(201,162,39,0.12);
}
.ballot-book-option .mini-cover {
  width: 32px; height: 48px;
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  flex-shrink: 0;
  border-radius: 2px;
  overflow: hidden;
}
.ballot-book-option .mini-cover img { width:100%; height:100%; object-fit:cover; }
.ballot-book-option .t { font-size: 14px; font-style: italic; color: var(--primary); font-weight: 600; line-height: 1.2; }
.ballot-book-option .a { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

.ballot-member-option .av { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
.ballot-member-option .n { font-size: 15px; font-style: italic; color: var(--primary); font-weight: 600; }

.ballot-text {
  width: 100%;
  padding: 14px;
  background: #fff;
  border: 2px solid var(--accent);
  border-radius: 8px;
  font-family: Georgia, serif;
  font-size: 16px;
  color: var(--text);
  box-sizing: border-box;
}

.ballot-rating-card {
  background: rgba(255,255,255,0.6);
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 10px;
  border-left: 3px solid var(--accent);
}
.ballot-rating-card .rt { font-size: 14px; font-style: italic; font-weight: 700; color: var(--primary); line-height: 1.2; }
.ballot-rating-card .ra { font-size: 11px; color: var(--text-muted); margin-top: 2px; margin-bottom: 10px; }
.ballot-stars { display: flex; justify-content: space-between; padding: 0 4px; }
.ballot-stars button {
  font-size: 34px;
  line-height: 1;
  color: rgba(91,70,54,0.2);
  background: none;
  border: none;
  padding: 6px;
  cursor: pointer;
  font-family: Georgia, serif;
}
.ballot-stars button.on { color: var(--accent); }

.ballot-nav {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  display: flex;
  gap: 8px;
  padding: 14px 18px;
  background: rgba(246, 245, 241, 0.92);
  backdrop-filter: blur(6px);
  border-top: 1px solid var(--border);
}
.ballot-nav .btn-back,
.ballot-nav .btn-next,
.ballot-nav .btn-submit {
  flex: 1;
  padding: 14px;
  border-radius: 8px;
  text-align: center;
  font-size: 15px;
  font-style: italic;
  font-weight: 600;
  font-family: Georgia, serif;
  border: none;
  cursor: pointer;
  text-decoration: none;
}
.ballot-nav .btn-back {
  flex: 0 0 64px;
  background: rgba(91,70,54,0.1);
  color: var(--primary);
}
.ballot-nav .btn-next { background: var(--primary); color: #f6f5f1; }
.ballot-nav .btn-submit { background: var(--accent); color: var(--text); }
.ballot-nav button[disabled] { opacity: 0.4; cursor: not-allowed; }

.ballot-card-msg {
  padding: 32px 20px;
  text-align: center;
  background: var(--bg-card);
  border-radius: var(--radius);
  border: 1px solid var(--border);
}
.ballot-card-msg h1 { font-style: italic; color: var(--primary); }

/* ===================== Presentation (desktop) ===================== */

.wrapped-stage {
  position: fixed; inset: 0;
  background: radial-gradient(ellipse at top, #f9f6ef 0%, #ebe3d2 100%);
  color: var(--text);
  font-family: Georgia, serif;
  overflow: hidden;
  cursor: pointer;
}

.wrapped-slide {
  position: absolute; inset: 0;
  display: none;
  padding: 48px 64px;
  box-sizing: border-box;
  flex-direction: column;
}
.wrapped-slide.is-active { display: flex; }

.wrapped-slide::before {
  content: '';
  position: absolute;
  inset: 24px;
  border: 1px solid var(--accent);
  opacity: 0.5;
  pointer-events: none;
  border-radius: 6px;
}

.slide-qmeta {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.3em;
  color: var(--accent);
  font-style: italic;
}
.slide-qtitle {
  font-size: 56px;
  margin: 8px 0 32px;
  font-weight: 400;
  font-style: italic;
  color: var(--primary);
  letter-spacing: -0.01em;
}

.slide-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
}
.slide-pick { text-align: center; padding: 14px 6px; transition: transform 350ms; }
.slide-pick .av {
  width: 64px; height: 64px; border-radius: 50%;
  background: var(--primary);
  color: #f6f5f1;
  margin: 0 auto 14px;
  display: flex; align-items: center; justify-content: center;
  font-weight: bold; font-size: 26px; font-family: Georgia, serif;
  overflow: hidden;
}
.slide-pick .av img { width: 100%; height: 100%; object-fit: cover; }
.slide-pick .name {
  font-size: 13px; text-transform: uppercase; letter-spacing: 0.2em;
  color: var(--text-muted); margin-bottom: 14px;
}
.slide-pick .cover {
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: #f6f5f1;
  aspect-ratio: 2/3;
  border-radius: 3px;
  padding: 14px;
  font-size: 14px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 10px;
  max-width: 200px;
  box-shadow: 2px 2px 0 rgba(0,0,0,0.1);
  text-align: center;
  line-height: 1.25;
  overflow: hidden;
  transition: all 350ms;
}
.slide-pick .cover img { width:100%; height:100%; object-fit: cover; }
.slide-pick .title-cap {
  font-size: 14px; font-style: italic; color: var(--primary);
}

.slide-pick.is-winner .av { background: var(--accent); color: var(--text); transform: scale(1.1); }
.slide-pick.is-winner .cover {
  box-shadow: 0 0 0 2px var(--accent), 4px 6px 12px rgba(201,162,39,0.4);
  transform: translateY(-6px);
}

.slide-caption {
  margin-top: 36px;
  text-align: center;
  font-style: italic;
  color: var(--text-muted);
  font-size: 16px;
}

/* Member-pick inner card */
.slide-pointed {
  background: rgba(91,70,54,0.08);
  border-radius: 6px;
  padding: 14px 8px;
  margin-top: 6px;
}
.slide-pointed .who-av {
  width: 72px; height: 72px; border-radius: 50%;
  background: var(--primary-light);
  color: #f6f5f1;
  margin: 0 auto 6px;
  display: flex; align-items: center; justify-content: center;
  font-weight: bold; font-size: 28px;
  overflow: hidden;
}
.slide-pointed .who-av img { width:100%; height:100%; object-fit:cover; }
.slide-pointed .who-name { font-size: 14px; font-style: italic; color: var(--primary); font-weight: 600; }
.slide-pick.is-winner .slide-pointed { background: rgba(201,162,39,0.18); }
.slide-pick.is-winner .slide-pointed .who-av { background: var(--accent); color: var(--text); transform: scale(1.1); }

/* Intro / Outro */
.slide-center {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  height: 100%;
  text-align: center;
}
.slide-center .ornament { font-size: 40px; color: var(--accent); }
.slide-center .big-title { font-size: 56px; font-style: italic; color: var(--primary); margin: 12px 0; }
.slide-center .big-year { font-size: 132px; font-weight: 700; color: var(--accent); letter-spacing: -0.04em; line-height: 1; }
.slide-center .tag { font-size: 14px; text-transform: uppercase; letter-spacing: 0.4em; color: var(--text-muted); margin-top: 18px; }

/* Stat slide */
.slide-stat .big {
  font-size: 220px; font-weight: 700; color: var(--primary);
  line-height: 1; text-align: center; letter-spacing: -0.04em; margin-top: 60px;
}
.slide-stat .stat-label { text-align: center; font-style: italic; color: var(--text-muted); font-size: 22px; margin-top: 24px; }
.slide-stat .stat-sub { text-align: center; font-size: 12px; color: var(--accent); text-transform: uppercase; letter-spacing: 0.3em; margin-top: 12px; }

/* Quote card */
.slide-quotes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 24px;
}
.slide-quote-cell {
  background: rgba(255,255,255,0.5);
  border-left: 3px solid var(--accent);
  padding: 22px 24px;
}
.slide-quote-cell .who { font-size: 12px; color: var(--accent); text-transform: uppercase; letter-spacing: 0.3em; margin-bottom: 10px; }
.slide-quote-cell .what { font-size: 24px; font-style: italic; color: var(--primary); line-height: 1.4; }
.slide-quote-cell .what.word { font-size: 44px; font-weight: 700; font-style: normal; }

/* Leaderboard */
.slide-lb { display: grid; gap: 8px; margin-top: 8px; }
.slide-lb-row {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: 18px;
  align-items: center;
  padding: 12px 18px;
  background: rgba(255,255,255,0.4);
  border-radius: 4px;
  font-size: 18px;
}
.slide-lb-row .rank { font-style: italic; color: var(--accent); font-weight: 700; font-size: 22px; }
.slide-lb-row .name { font-style: italic; color: var(--primary); }
.slide-lb-row .score { font-weight: 700; color: var(--primary); }
.slide-lb-row.top { background: rgba(201,162,39,0.2); border-left: 4px solid var(--accent); }

/* Finale */
.wrapped-slide.slide-finale {
  background: radial-gradient(ellipse at center, var(--accent) 0%, #8a6b15 100%);
  color: #fff8e7;
}
.slide-finale::before { border-color: rgba(255,248,231,0.5); }
.slide-finale .finale-label {
  font-size: 13px; text-transform: uppercase; letter-spacing: 0.3em;
  color: rgba(255,248,231,0.8); text-align: center; margin-top: 12px;
}
.slide-finale .finale-h { font-size: 44px; margin: 10px 0 22px; font-style: italic; text-align: center; }
.slide-finale .finale-cover {
  background: linear-gradient(135deg, #2a1808, #1a0e04);
  aspect-ratio: 2/3;
  width: 220px;
  margin: 14px auto;
  display: flex; align-items: center; justify-content: center;
  padding: 18px;
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  color: #fff8e7;
  box-shadow: 4px 6px 16px rgba(0,0,0,0.4);
  line-height: 1.25;
  overflow: hidden;
}
.slide-finale .finale-cover img { width:100%; height:100%; object-fit:cover; }
.slide-finale .finale-title { text-align: center; font-size: 32px; font-style: italic; margin-top: 14px; }
.slide-finale .finale-author { text-align: center; font-size: 14px; opacity: 0.9; }
.slide-finale .finale-rating { text-align: center; font-size: 56px; font-weight: 700; margin-top: 20px; letter-spacing: 0.05em; }
.slide-finale .finale-per-member {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 20px;
  max-width: 600px; margin-left: auto; margin-right: auto;
}
.slide-finale .finale-per-member .cell { text-align: center; font-size: 12px; }
.slide-finale .finale-per-member .who { opacity: 0.85; text-transform: uppercase; letter-spacing: 0.2em; }
.slide-finale .finale-per-member .stars-sm { font-size: 18px; color: #fff8e7; letter-spacing: 2px; margin-top: 4px; }

/* Mobile notice for /wrapped */
.wrapped-mobile-notice {
  padding: 32px 20px;
  text-align: center;
  font-family: Georgia, serif;
  color: var(--primary);
}

/* Hide ornament border on small screens for /wrapped */
@media (max-width: 720px) {
  .wrapped-slide::before { inset: 12px; }
  .slide-qtitle { font-size: 32px; }
  .slide-stat .big { font-size: 120px; margin-top: 20px; }
  .slide-center .big-year { font-size: 88px; }
  .slide-finale .finale-per-member { grid-template-columns: repeat(2, 1fr); }
}

/* Wrapped admin */
.wrapped-admin-grid { display: grid; gap: 16px; max-width: 640px; }
.wrapped-admin-card { background: var(--bg-card); padding: 18px; border-radius: var(--radius); border: 1px solid var(--border); }
.wrapped-admin-card h3 { margin: 0 0 8px; }
.wrapped-admin-card form { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.wrapped-admin-card input[type="number"] { padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; width: 100px; font-family: inherit; }
.wrapped-admin-status { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.wrapped-admin-status .row { display: flex; align-items: center; gap: 10px; font-size: 14px; }
.wrapped-admin-status .row img { width: 28px; height: 28px; border-radius: 50%; object-fit: cover; }
.wrapped-admin-status .row .pill { margin-left: auto; padding: 2px 10px; border-radius: 10px; font-size: 11px; }
.wrapped-admin-status .row .pill.done { background: rgba(16,185,129,0.15); color: #065f46; }
.wrapped-admin-status .row .pill.pending { background: rgba(91,70,54,0.1); color: var(--primary); }
`;
```

- [ ] **Step 2: Append wrapped styles to the main stylesheet**

In `src/styles.ts`, at the end of the file (after the existing `export const styles = ...` definition), add:

```typescript
import { wrappedStyles } from './styles-wrapped';
```

at the top of the file, and append `+ wrappedStyles` to the existing styles export. The cleanest minimal-edit approach: find the line `export const styles = \`` at the top, change it to `export const styles = ` (no template literal start), then wrap the existing CSS in template literal backticks named differently, and concatenate. If the existing file's structure makes this awkward, the simplest pattern is:

```typescript
// at top of file
import { wrappedStyles } from './styles-wrapped';

// at bottom (after existing `export const styles = ...`)
// Re-export with wrapped CSS appended:
// (replace the existing `export const styles` line below with this combined form)
```

The actual change: find `export const styles = \`` at the start of the existing definition and the matching closing backtick. Rename the inner variable from `styles` to `_baseStyles`, then add:

```typescript
export const styles = _baseStyles + wrappedStyles;
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify CSS still serves**

Run `npm run dev`. Then:

```bash
curl -s http://localhost:8787/styles.css | tail -5
```

Expected: the last lines of the CSS include the `.wrapped-admin-status .pill.pending` rule from `wrappedStyles`. Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/styles.ts src/styles-wrapped.ts
git commit -m "feat: wrapped-specific stylesheet (ballot + presentation)"
```

---

## Task 8: Ballot page — GET handler and rendering

**Files:**
- Create: `src/pages/wrapped/ballot.ts`
- Create: `src/pages/wrapped/ballot-misc.ts`
- Modify: `src/index.ts`

- [ ] **Step 1: Create `src/pages/wrapped/ballot-misc.ts`**

```typescript
import { User } from '../../auth';

function shell(inner: string, user: User, isAdmin: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped Ballot - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">${inner}</div>
</body>
</html>`;
}

export function ballotClosedPage(user: User, isAdmin: boolean): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>The ballot isn't open yet</h1>
      <p>Once the admin opens this year's ballot, you'll be able to fill it out here.</p>
    </div>
  `, user, isAdmin);
}

export function ballotSubmittedPage(user: User, isAdmin: boolean, allSubmitted: boolean): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>✓ Ballot submitted</h1>
      <p>${allSubmitted
        ? 'Everyone has submitted! The admin can unlock the reveal whenever you\'re ready to watch together.'
        : 'Waiting for the rest of the club to submit theirs.'}</p>
    </div>
  `, user, isAdmin);
}

export function ballotEmptyPoolPage(user: User, isAdmin: boolean, year: number): string {
  return shell(`
    <div class="ballot-card-msg">
      <h1>No books to vote on yet</h1>
      <p>The ${year} reading pool is empty — completed books for ${year} need to be set up before the ballot can be filled.</p>
      ${isAdmin ? '<p><a href="/admin/wrapped">Open the wrapped admin →</a></p>' : ''}
    </div>
  `, user, isAdmin);
}
```

- [ ] **Step 2: Create `src/pages/wrapped/ballot.ts` with the renderer**

```typescript
import { User } from '../../auth';
import { BallotQuestion, BallotAnswer, EligibleBook, BallotMember, UserBookRating } from '../../db-wrapped';

interface BallotState {
  user: User;
  isAdmin: boolean;
  year: number;
  questions: BallotQuestion[];
  answers: BallotAnswer[];               // existing answers for this user/year
  ratings: UserBookRating[];             // existing ratings for this user/year
  eligibleBooks: EligibleBook[];
  members: BallotMember[];               // for member_pick questions (excludes self)
  // Progress: each question is 1 step (1..N), each rated book is 1 step (N+1..N+B).
  totalSteps: number;
  currentStep: number;                   // 1-based; if questions are all answered and not all books rated, points into ratings range
}

export function ballotPage(state: BallotState): string {
  const {
    user, isAdmin, year, questions, answers, ratings,
    eligibleBooks, members, totalSteps, currentStep,
  } = state;

  const numQuestions = questions.length;
  const numBooks = eligibleBooks.length;
  const answeredByQ = new Map<number, BallotAnswer>(answers.map(a => [a.question_id, a]));
  const ratingByBook = new Map<number, number>(ratings.map(r => [r.book_id, r.rating]));

  // currentStep is 1..numQuestions for questions, numQuestions+1..numQuestions+numBooks for ratings
  const onQuestionScreen = currentStep <= numQuestions;
  const progressPct = Math.round((currentStep / totalSteps) * 100);

  let content: string;
  let bottomNav: string;

  if (onQuestionScreen) {
    const q = questions[currentStep - 1];
    const existing = answeredByQ.get(q.id);
    content = renderQuestion(q, existing, eligibleBooks, members, user.id);
    bottomNav = renderQuestionNav(currentStep, q.id);
  } else {
    // Ratings screen — render all books with current ratings
    content = renderRatings(eligibleBooks, ratingByBook);
    const allRated = numBooks > 0 && eligibleBooks.every(b => ratingByBook.has(b.id));
    bottomNav = renderRatingsNav(numQuestions, allRated);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped Ballot - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="ballot-shell">
    <div class="ballot-progress"><div style="width: ${progressPct}%"></div></div>
    ${content}
    ${bottomNav}
  </div>
</body>
</html>`;
}

function renderQuestion(
  q: BallotQuestion,
  existing: BallotAnswer | undefined,
  books: EligibleBook[],
  members: BallotMember[],
  selfId: number,
): string {
  const meta = `<div class="ballot-qmeta">Question ${q.position} of 13</div>`;
  const title = `<h1 class="ballot-qtitle">${q.emoji ?? ''} ${escapeHtml(q.title)}</h1>`;
  const hint = q.hint ? `<div class="ballot-qhint">— ${escapeHtml(q.hint)} —</div>` : '';

  let options: string;
  if (q.question_type === 'book_pick') {
    const selectedBookId = existing?.book_id ?? null;
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      ${books.map(b => `
        <button type="submit" name="book_id" value="${b.id}" class="ballot-book-option ${selectedBookId === b.id ? 'is-selected' : ''}">
          <div class="mini-cover">${b.cover_url ? `<img src="${b.cover_url}" alt="">` : ''}</div>
          <div><div class="t">${escapeHtml(b.title)}</div><div class="a">${escapeHtml(b.author)}</div></div>
        </button>
      `).join('')}
    </form>`;
  } else if (q.question_type === 'member_pick') {
    const selectedUserId = existing?.target_user_id ?? null;
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      ${members.filter(m => m.id !== selfId).map(m => `
        <button type="submit" name="target_user_id" value="${m.id}" class="ballot-member-option ${selectedUserId === m.id ? 'is-selected' : ''}">
          <img src="${m.avatar_url}" alt="" class="av">
          <div class="n">${escapeHtml(m.display_name)}</div>
        </button>
      `).join('')}
    </form>`;
  } else {
    const existingText = existing?.text_value ?? '';
    options = `<form method="post" action="/wrapped/ballot/answer" class="ballot-options">
      <input type="hidden" name="question_id" value="${q.id}">
      <input type="text" name="text_value" class="ballot-text" maxlength="280" placeholder="one line…" value="${escapeHtml(existingText)}" autofocus>
      <button type="submit" class="btn-next" style="margin-top: 10px; padding: 14px; border-radius: 8px; background: var(--primary); color: #f6f5f1; border: none; font-family: Georgia, serif; font-size: 15px; font-style: italic; font-weight: 600; cursor: pointer;">Save & continue →</button>
    </form>`;
  }

  return `${meta}${title}${hint}${options}`;
}

function renderRatings(books: EligibleBook[], ratingByBook: Map<number, number>): string {
  return `
    <div class="ballot-qmeta">Final step</div>
    <h1 class="ballot-qtitle">Rate this year's reads</h1>
    <div class="ballot-qhint">— tap to rate, 1 to 5 stars —</div>
    ${books.map(b => {
      const r = ratingByBook.get(b.id) ?? 0;
      return `
        <div class="ballot-rating-card">
          <div class="rt">${escapeHtml(b.title)}</div>
          <div class="ra">${escapeHtml(b.author)}</div>
          <form method="post" action="/wrapped/ballot/rating" class="ballot-stars">
            <input type="hidden" name="book_id" value="${b.id}">
            ${[1,2,3,4,5].map(n => `
              <button type="submit" name="rating" value="${n}" class="${n <= r ? 'on' : ''}" aria-label="Rate ${n}">★</button>
            `).join('')}
          </form>
        </div>
      `;
    }).join('')}
  `;
}

function renderQuestionNav(currentStep: number, questionId: number): string {
  const backHref = currentStep > 1 ? `/wrapped/ballot?step=${currentStep - 1}` : '/';
  // For short_text the form has its own submit; for book/member picks the option-buttons ARE the submit.
  // Back link is always shown.
  return `
    <div class="ballot-nav">
      <a href="${backHref}" class="btn-back">←</a>
      <a href="/wrapped/ballot?step=${currentStep + 1}" class="btn-next">Skip →</a>
    </div>
  `;
}

function renderRatingsNav(numQuestions: number, allRated: boolean): string {
  return `
    <form method="post" action="/wrapped/ballot/submit" class="ballot-nav">
      <a href="/wrapped/ballot?step=${numQuestions}" class="btn-back">←</a>
      <button type="submit" class="btn-submit" ${allRated ? '' : 'disabled'}>${allRated ? 'Submit ballot ✓' : 'Rate all books to submit'}</button>
    </form>
  `;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
```

- [ ] **Step 3: Wire the GET handler in `src/index.ts`**

Remove the `app.get('/wrapped/ballot', ...)` placeholder. Add imports at the top:

```typescript
import {
  getWrappedYear, isBallotOpen, isRevealUnlocked,
  getBallotQuestions, getEligibleBooks, getAllBallotMembers,
  getUserBallotAnswers, getUserRatingsForYear, hasSubmitted,
  getAllSubmissionStatus,
} from './db-wrapped';
import { ballotPage } from './pages/wrapped/ballot';
import { ballotClosedPage, ballotSubmittedPage, ballotEmptyPoolPage } from './pages/wrapped/ballot-misc';
```

Then add the route handler (replacing the placeholder):

```typescript
app.get('/wrapped/ballot', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);

  if (!open) return c.html(ballotClosedPage(user, isAdmin));

  const submitted = await hasSubmitted(c.env.DB, year, user.id);
  if (submitted) {
    const status = await getAllSubmissionStatus(c.env.DB, year);
    const allSubmitted = status.every(s => s.submitted);
    return c.html(ballotSubmittedPage(user, isAdmin, allSubmitted));
  }

  const [questions, eligibleBooks, members, answers, ratings] = await Promise.all([
    getBallotQuestions(c.env.DB, year),
    getEligibleBooks(c.env.DB, year),
    getAllBallotMembers(c.env.DB),
    getUserBallotAnswers(c.env.DB, year, user.id),
    getUserRatingsForYear(c.env.DB, year, user.id),
  ]);

  if (eligibleBooks.length === 0) return c.html(ballotEmptyPoolPage(user, isAdmin, year));

  const totalSteps = questions.length + eligibleBooks.length;

  // Determine resume step: first unanswered question; if all answered, the ratings screen.
  let resumeStep = questions.length + 1; // default to ratings
  for (let i = 0; i < questions.length; i++) {
    if (!answers.find(a => a.question_id === questions[i].id)) {
      resumeStep = i + 1;
      break;
    }
  }

  const requestedStep = parseInt(c.req.query('step') ?? '', 10);
  const stepFromQuery = Number.isFinite(requestedStep) && requestedStep >= 1 && requestedStep <= questions.length + 1
    ? requestedStep
    : null;

  const currentStep = stepFromQuery ?? resumeStep;

  return c.html(ballotPage({
    user, isAdmin, year, questions, answers, ratings, eligibleBooks, members,
    totalSteps, currentStep,
  }));
});
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 5: Verify the ballot page renders**

Run `npm run dev`. Then in the browser, log in as `mack` (password `mack`). Open the wrangler local DB and force `ballot_open=true`:

```bash
wrangler d1 execute book-club-db --local --command "UPDATE settings SET value='true' WHERE key='ballot_open';"
```

Then visit `http://localhost:8787/wrapped/ballot`. Expected:
- See "Question 1 of 13"
- See "📖 Favorite book of the year"
- See a list of book options with covers (placeholders if no cover_url)
- A progress bar near the top, ~4-5% filled
- Bottom-fixed back/skip nav

Stop the dev server.

- [ ] **Step 6: Commit**

```bash
git add src/pages/wrapped/ballot.ts src/pages/wrapped/ballot-misc.ts src/index.ts
git commit -m "feat: ballot mobile page renderer + GET handler with resume-at-last"
```

---

## Task 9: Ballot — save answer POST

**Files:**
- Modify: `src/index.ts`

- [ ] **Step 1: Replace the placeholder POST handler**

Replace the placeholder `app.post('/wrapped/ballot/answer', ...)` with:

```typescript
app.post('/wrapped/ballot/answer', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.redirect('/wrapped/ballot');

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.redirect('/wrapped/ballot');
  }

  const body = await c.req.parseBody();
  const questionId = parseInt(String(body.question_id ?? ''), 10);
  if (!Number.isFinite(questionId)) return c.text('Bad request', 400);

  const questions = await getBallotQuestions(c.env.DB, year);
  const q = questions.find(q => q.id === questionId);
  if (!q) return c.text('Unknown question', 400);

  const eligibleBooks = await getEligibleBooks(c.env.DB, year);
  const eligibleIds = new Set(eligibleBooks.map(b => b.id));

  if (q.question_type === 'book_pick') {
    const bookId = parseInt(String(body.book_id ?? ''), 10);
    if (!Number.isFinite(bookId) || !eligibleIds.has(bookId)) return c.text('Invalid book', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { book_id: bookId });
  } else if (q.question_type === 'member_pick') {
    const targetUserId = parseInt(String(body.target_user_id ?? ''), 10);
    if (!Number.isFinite(targetUserId)) return c.text('Invalid member', 400);
    if (targetUserId === user.id) return c.text('Cannot pick yourself', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { target_user_id: targetUserId });
  } else { // short_text
    const text = String(body.text_value ?? '').trim().slice(0, 280);
    if (!text) return c.text('Text required', 400);
    await upsertBallotAnswer(c.env.DB, q.id, user.id, { text_value: text });
  }

  // Advance to the next question screen
  const nextStep = q.position + 1; // 1-based; positions are 1..13
  return c.redirect(`/wrapped/ballot?step=${nextStep}`);
});
```

Also add the new import: `upsertBallotAnswer` from `./db-wrapped` (extend the existing import line).

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify saving an answer works**

Run `npm run dev`. Log in as mack. Go to `/wrapped/ballot`, click a book option for question 1.

Expected: redirected to `/wrapped/ballot?step=2` showing question 2 (Best discussion).

Verify the answer was saved:
```bash
wrangler d1 execute book-club-db --local --command "SELECT q.title, ba.book_id FROM ballot_answers ba JOIN ballot_questions q ON q.id=ba.question_id WHERE ba.user_id=(SELECT id FROM users WHERE username='mack');"
```

Expected: one row, title = "Favorite book of the year", book_id set.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: ballot answer POST with type-aware validation"
```

---

## Task 10: Ballot — save rating POST

**Files:**
- Modify: `src/index.ts`

- [ ] **Step 1: Replace placeholder rating POST**

Replace the placeholder `app.post('/wrapped/ballot/rating', ...)` with:

```typescript
app.post('/wrapped/ballot/rating', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.redirect('/wrapped/ballot');

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.redirect('/wrapped/ballot');
  }

  const body = await c.req.parseBody();
  const bookId = parseInt(String(body.book_id ?? ''), 10);
  const rating = parseInt(String(body.rating ?? ''), 10);
  if (!Number.isFinite(bookId) || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return c.text('Bad request', 400);
  }

  const eligibleBooks = await getEligibleBooks(c.env.DB, year);
  if (!eligibleBooks.some(b => b.id === bookId)) return c.text('Invalid book', 400);

  await setUserBookRating(c.env.DB, bookId, user.id, rating);

  const questions = await getBallotQuestions(c.env.DB, year);
  return c.redirect(`/wrapped/ballot?step=${questions.length + 1}`);
});
```

Add `setUserBookRating` to the existing `./db-wrapped` import.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify rating save works**

`npm run dev`. As mack, navigate to step 14 by visiting `/wrapped/ballot?step=14`. Tap a 4-star rating on the first book.

Expected: page reloads, that book's stars show 4 filled.

```bash
wrangler d1 execute book-club-db --local --command "SELECT b.title, br.rating FROM book_ratings br JOIN books b ON b.id=br.book_id WHERE br.user_id=(SELECT id FROM users WHERE username='mack');"
```

Expected: one row with the rated book and rating=4.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: ballot rating POST"
```

---

## Task 11: Ballot — submit endpoint with validation

**Files:**
- Modify: `src/index.ts`

- [ ] **Step 1: Replace placeholder submit POST**

Replace `app.post('/wrapped/ballot/submit', ...)` with:

```typescript
app.post('/wrapped/ballot/submit', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const year = await getWrappedYear(c.env.DB);
  const open = await isBallotOpen(c.env.DB);
  if (!open) return c.redirect('/wrapped/ballot');

  if (await hasSubmitted(c.env.DB, year, user.id)) {
    return c.redirect('/wrapped/ballot');
  }

  const [questions, eligibleBooks, answers, ratings] = await Promise.all([
    getBallotQuestions(c.env.DB, year),
    getEligibleBooks(c.env.DB, year),
    getUserBallotAnswers(c.env.DB, year, user.id),
    getUserRatingsForYear(c.env.DB, year, user.id),
  ]);

  // All questions answered?
  const answeredIds = new Set(answers.map(a => a.question_id));
  const missingQuestion = questions.find(q => !answeredIds.has(q.id));
  if (missingQuestion) {
    return c.redirect(`/wrapped/ballot?step=${missingQuestion.position}`);
  }

  // All books rated?
  const ratedIds = new Set(ratings.map(r => r.book_id));
  const missingRating = eligibleBooks.find(b => !ratedIds.has(b.id));
  if (missingRating) {
    return c.redirect(`/wrapped/ballot?step=${questions.length + 1}`);
  }

  await recordSubmission(c.env.DB, year, user.id);
  return c.redirect('/wrapped/ballot');
});
```

Add `recordSubmission` to the existing `./db-wrapped` import.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify submit guards work**

`npm run dev`. As mack, attempt to submit while questions are unanswered. You'll need to manually POST or use the UI: the rating screen's Submit button is disabled when ratings are incomplete (client-side), so to test server enforcement, run:

```bash
# Get mack's session cookie value first by inspecting browser dev tools or:
wrangler d1 execute book-club-db --local --command "SELECT id FROM sessions WHERE user_id=(SELECT id FROM users WHERE username='mack') ORDER BY expires_at DESC LIMIT 1;"
# Then with that session value:
curl -i -X POST http://localhost:8787/wrapped/ballot/submit -b "session=<paste-session-id>"
```

Expected: `302 Found` with a `Location: /wrapped/ballot?step=N` redirect pointing at an unanswered question (NOT a submission-success redirect to `/wrapped/ballot`).

Now answer all 13 questions and rate all 10 books via the UI. Then click Submit on the ratings screen.

Expected: redirected to `/wrapped/ballot` showing "✓ Ballot submitted".

```bash
wrangler d1 execute book-club-db --local --command "SELECT * FROM ballot_submissions;"
```

Expected: one row for user_id=mack's id, year=2024.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: ballot submit endpoint with completeness validation"
```

---

## Task 12: Admin panel for wrapped

**Files:**
- Create: `src/pages/wrapped/admin.ts`
- Modify: `src/pages/admin.ts`
- Modify: `src/pages/dashboard.ts`
- Modify: `src/index.ts`

- [ ] **Step 1: Create the wrapped admin page**

Create `src/pages/wrapped/admin.ts`:

```typescript
import { User } from '../../auth';
import { SubmissionStatus } from '../../db-wrapped';

export function wrappedAdminPage(
  user: User,
  year: number,
  ballotOpen: boolean,
  revealUnlocked: boolean,
  status: SubmissionStatus[],
): string {
  const submittedCount = status.filter(s => s.submitted).length;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped Admin - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      <a href="/admin" class="nav-link active">Admin</a>
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Wrapped Admin</h1>
      <p>Year ${year} · ${submittedCount} of ${status.length} submitted</p>
    </div>

    <div class="wrapped-admin-grid">

      <div class="wrapped-admin-card">
        <h3>Year</h3>
        <form method="post" action="/admin/wrapped/year">
          <input type="number" name="year" value="${year}" min="2020" max="2100" required>
          <button type="submit" class="btn btn-primary">Set year</button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Ballot</h3>
        <p>${ballotOpen ? '🟢 Open — members can fill out.' : '🔴 Closed — members see "not open yet".'}</p>
        <form method="post" action="/admin/wrapped/ballot-open">
          <input type="hidden" name="open" value="${ballotOpen ? 'false' : 'true'}">
          <button type="submit" class="btn ${ballotOpen ? 'btn-danger' : 'btn-success'}">
            ${ballotOpen ? 'Close ballot' : 'Open ballot'}
          </button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Reveal</h3>
        <p>${revealUnlocked ? '🟢 Unlocked — anyone can view the presentation.' : '🔴 Locked — /wrapped shows the "coming soon" page.'}</p>
        <form method="post" action="/admin/wrapped/reveal">
          <input type="hidden" name="unlocked" value="${revealUnlocked ? 'false' : 'true'}">
          <button type="submit" class="btn ${revealUnlocked ? 'btn-danger' : 'btn-success'}">
            ${revealUnlocked ? 'Lock reveal' : 'Unlock reveal'}
          </button>
        </form>
      </div>

      <div class="wrapped-admin-card">
        <h3>Submissions</h3>
        <div class="wrapped-admin-status">
          ${status.map(s => `
            <div class="row">
              <img src="${s.avatar_url}" alt="${s.display_name}">
              <span>${s.display_name}</span>
              <span class="pill ${s.submitted ? 'done' : 'pending'}">${s.submitted ? 'submitted' : 'pending'}</span>
            </div>
          `).join('')}
        </div>
      </div>

    </div>
  </div>
</body>
</html>`;
}
```

- [ ] **Step 2: Simplify the top-level admin page**

Open `src/pages/admin.ts`. Replace its entire contents with:

```typescript
import { User } from '../auth';

export function adminPage(user: User): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      <a href="/admin" class="nav-link active">Admin</a>
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <div class="page-header">
      <h1>Admin</h1>
    </div>
    <div class="admin-section">
      <h2>Sections</h2>
      <ul>
        <li><a href="/admin/wrapped">Wrapped Admin</a></li>
      </ul>
    </div>
  </div>
</body>
</html>`;
}
```

- [ ] **Step 3: Wire admin routes in `src/index.ts`**

Replace the placeholder `/admin/wrapped*` routes with real ones:

```typescript
app.get('/admin/wrapped', requireAuth(), requireAdmin(), async (c) => {
  const user = c.get('user')!;
  const [year, ballotOpen, revealUnlocked] = await Promise.all([
    getWrappedYear(c.env.DB),
    isBallotOpen(c.env.DB),
    isRevealUnlocked(c.env.DB),
  ]);
  const status = await getAllSubmissionStatus(c.env.DB, year);
  return c.html(wrappedAdminPage(user, year, ballotOpen, revealUnlocked, status));
});

app.post('/admin/wrapped/year', requireAuth(), requireAdmin(), async (c) => {
  const body = await c.req.parseBody();
  const year = parseInt(String(body.year ?? ''), 10);
  if (Number.isFinite(year) && year >= 2020 && year <= 2100) {
    await setWrappedYear(c.env.DB, year);
  }
  return c.redirect('/admin/wrapped');
});

app.post('/admin/wrapped/ballot-open', requireAuth(), requireAdmin(), async (c) => {
  const body = await c.req.parseBody();
  await setBallotOpen(c.env.DB, String(body.open ?? '') === 'true');
  return c.redirect('/admin/wrapped');
});

app.post('/admin/wrapped/reveal', requireAuth(), requireAdmin(), async (c) => {
  const body = await c.req.parseBody();
  await setRevealUnlocked(c.env.DB, String(body.unlocked ?? '') === 'true');
  return c.redirect('/admin/wrapped');
});
```

Add imports: `setWrappedYear, setBallotOpen, setRevealUnlocked` to the `./db-wrapped` import line, plus `wrappedAdminPage` from `./pages/wrapped/admin`.

- [ ] **Step 4: Wire home dashboard's "reveal unlocked" passthrough**

In `src/index.ts`, update the `GET /` handler to call `isRevealUnlocked(c.env.DB)` and pass the result to `dashboardPage`. The current call should look like:

```typescript
app.get('/', async (c) => {
  const user = c.get('user');
  if (!user) return c.redirect('/login');
  const isAdmin = user.username === 'mack';
  const wrappedUnlocked = await isRevealUnlocked(c.env.DB);
  return c.html(dashboardPage({ user, isAdmin, wrappedUnlocked }));
});
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 6: Verify admin panel works**

`npm run dev`. Log in as mack. Visit `/admin/wrapped`.

Expected:
- Year shows 2024 with editable number input
- Ballot section shows "🟢 Open" or "🔴 Closed" with toggle button (depending on the state set by previous task verification)
- Reveal section shows current state with toggle
- Submissions section lists all 4 members with a pill showing submitted/pending

Toggle "Open ballot" if closed. Verify the pill flips. Then verify the DB:

```bash
wrangler d1 execute book-club-db --local --command "SELECT * FROM settings;"
```

Expected: `ballot_open` reflects the latest toggle state.

Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add src/pages/wrapped/admin.ts src/pages/admin.ts src/index.ts
git commit -m "feat: wrapped admin panel (year, ballot, reveal, submission status)"
```

---

## Task 13: Presentation shell + keyboard nav

**Files:**
- Create: `src/pages/wrapped/presentation.ts`
- Modify: `src/index.ts`

- [ ] **Step 1: Create the presentation page skeleton**

Create `src/pages/wrapped/presentation.ts`:

```typescript
import { User } from '../../auth';
import {
  AnswerWithVoter, BallotQuestion, BallotMember,
  BookLeaderboardEntry, WrappedStats,
} from '../../db-wrapped';

export interface PresentationData {
  user: User;
  isAdmin: boolean;
  year: number;
  stats: WrappedStats;
  questions: BallotQuestion[];
  answers: AnswerWithVoter[];           // all answers for the year
  members: BallotMember[];
  leaderboard: BookLeaderboardEntry[];
}

export function presentationPage(d: PresentationData): string {
  const slides = renderSlides(d);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${d.year} Wrapped - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="wrapped-stage" id="stage">
    ${slides.map((html, i) => `<section class="wrapped-slide ${i === 0 ? 'is-active' : ''}" data-index="${i}">${html}</section>`).join('')}
  </div>
  <script>
    (function() {
      var slides = Array.prototype.slice.call(document.querySelectorAll('.wrapped-slide'));
      var current = 0;
      function show(i) {
        if (i < 0 || i >= slides.length) return;
        slides[current].classList.remove('is-active');
        slides[i].classList.add('is-active');
        current = i;
      }
      function next() { if (current < slides.length - 1) show(current + 1); }
      function prev() { if (current > 0) show(current - 1); }
      document.getElementById('stage').addEventListener('click', next);
      document.addEventListener('keydown', function(e) {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
        else if (e.key === 'ArrowLeft' || e.key === 'Backspace') { e.preventDefault(); prev(); }
        else if (e.key === 'Escape') { window.location.href = '/'; }
      });
    })();
  </script>
</body>
</html>`;
}

function renderSlides(d: PresentationData): string[] {
  // Placeholder list — Tasks 14-19 fill these in. For now, every slide
  // is a simple placeholder so the controller can be tested end-to-end.
  const slides: string[] = [];
  slides.push(`<div class="slide-center"><div class="ornament">❦</div><h2 class="big-title">Cliffhanger Club</h2><div class="big-year">${d.year}</div><div class="tag">Year in Review</div></div>`);
  slides.push(`<div class="slide-center"><div class="big-title">… more slides coming …</div></div>`);
  slides.push(`<div class="slide-center"><div class="big-title">See you in ${d.year + 1}</div><div class="tag">— Cliffhanger Club —</div></div>`);
  return slides;
}

export function presentationLockedPage(user: User, isAdmin: boolean): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped - Cliffhanger Club</title>
  <link rel="icon" type="image/png" href="/images/logo.png">
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <nav class="navbar">
    <a href="/" class="nav-brand">
      <img src="/images/logo.png" alt="Cliffhanger Club" class="nav-logo">
    </a>
    <div class="nav-links">
      <a href="/" class="nav-link">Home</a>
      <a href="/books" class="nav-link">Books</a>
      <a href="/wrapped" class="nav-link active">Wrapped</a>
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>
  <div class="container">
    <div class="ballot-card-msg">
      <h1>Wrapped is locked</h1>
      <p>The admin will unlock the reveal when the club is ready to watch together.</p>
      <p><a href="/wrapped/ballot">Fill out your ballot →</a></p>
    </div>
  </div>
</body>
</html>`;
}
```

- [ ] **Step 2: Wire `/wrapped` GET route**

Replace the placeholder `/wrapped` route in `src/index.ts`:

```typescript
app.get('/wrapped', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const unlocked = await isRevealUnlocked(c.env.DB);
  if (!unlocked) return c.html(presentationLockedPage(user, isAdmin));

  const year = await getWrappedYear(c.env.DB);
  const [stats, questions, answers, members, leaderboard] = await Promise.all([
    getWrappedStats(c.env.DB, year),
    getBallotQuestions(c.env.DB, year),
    getAllAnswersForYear(c.env.DB, year),
    getAllBallotMembers(c.env.DB),
    getRatingsLeaderboard(c.env.DB, year),
  ]);

  return c.html(presentationPage({
    user, isAdmin, year, stats, questions, answers, members, leaderboard,
  }));
});
```

Add imports: `presentationPage, presentationLockedPage` from `./pages/wrapped/presentation`. Also add `getWrappedStats, getAllAnswersForYear, getRatingsLeaderboard` to the `./db-wrapped` import.

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify the shell works**

`npm run dev`. As mack, unlock the reveal via /admin/wrapped. Then visit `/wrapped`.

Expected:
- Full-viewport parchment background
- Slide 1 shows "Cliffhanger Club / 2024 / Year in Review"
- Press Space → moves to "… more slides coming …"
- Press Space → moves to "See you in 2025"
- Press ← → moves back
- Press Esc → returns to /

Lock the reveal again via /admin/wrapped. Visit `/wrapped`.

Expected: locked page with link to /wrapped/ballot.

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts src/index.ts
git commit -m "feat: presentation shell with click/keyboard slide navigation"
```

---

## Task 14: Slide content — intro, stats, outro

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Replace the `renderSlides` placeholder with real intro/stats/outro**

In `src/pages/wrapped/presentation.ts`, replace the `renderSlides` function with:

```typescript
function renderSlides(d: PresentationData): string[] {
  const slides: string[] = [];

  // 1. Intro
  slides.push(`
    <div class="slide-center">
      <div class="ornament">❦</div>
      <h2 class="big-title">Cliffhanger Club</h2>
      <div class="big-year">${d.year}</div>
      <div class="tag">— Year in Review —</div>
    </div>
  `);

  // 2-4. Stats
  slides.push(slideStat('This year we read', d.stats.total_books, 'books, cover to cover',
    d.stats.oldest_year && d.stats.newest_year ? `— from ${d.stats.oldest_year} to ${d.stats.newest_year} —` : ''));
  if (d.stats.oldest_year !== null && d.stats.newest_year !== null) {
    const span = d.stats.newest_year - d.stats.oldest_year;
    slides.push(slideStat('Spanning', span, span === 1 ? 'year of publication history' : 'years of publication history',
      `— ${d.stats.oldest_year} → ${d.stats.newest_year} —`));
  }
  slides.push(slideStat('Across', d.stats.distinct_authors, 'different authors', ''));

  // (Tasks 15-19 will add book-pick, member-pick, quote, leaderboard, and finale slides here.)

  // Outro
  slides.push(`
    <div class="slide-center">
      <div class="ornament">❦</div>
      <div class="big-title">See you in ${d.year + 1}</div>
      <div class="tag">— Cliffhanger Club —</div>
    </div>
  `);

  return slides;
}

function slideStat(label: string, value: number | string, suffix: string, sub: string): string {
  return `
    <div class="slide-stat" style="display:flex;flex-direction:column;justify-content:center;height:100%;">
      <div class="slide-qmeta" style="text-align:center;">${escapeHtml(label)}</div>
      <div class="big">${value}</div>
      <div class="stat-label">${escapeHtml(suffix)}</div>
      ${sub ? `<div class="stat-sub">${escapeHtml(sub)}</div>` : ''}
    </div>
  `;
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify intro and stats render**

`npm run dev`. Visit `/wrapped` (reveal still unlocked).

Expected:
- Slide 1: "Cliffhanger Club / 2024 / Year in Review"
- Slide 2: "This year we read / 10 / books, cover to cover / — from 1847 to 2023 —"
- Slide 3: "Spanning / 176 / years of publication history / — 1847 → 2023 —"
- Slide 4: "Across / 10 / different authors"
- Final slide: "See you in 2025"

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: intro, stat, and outro slides"
```

---

## Task 15: Slide content — book-pick reveals (Layout C)

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Add the book-pick reveal renderer**

In `src/pages/wrapped/presentation.ts`, add helper functions above `renderSlides`:

```typescript
interface VoterCard {
  voter_id: number;
  voter_display_name: string;
  voter_avatar_url: string;
  book_id: number | null;
  book_title: string | null;
  book_cover_url: string | null;
  isWinner: boolean;
}

function tallyBookPicks(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): {
  cards: VoterCard[];
  winnerBookIds: Set<number>;
  caption: string;
} {
  const qAnswers = answers.filter(a => a.question_id === question.id);
  // Count votes per book
  const counts = new Map<number, number>();
  for (const a of qAnswers) {
    if (a.book_id !== null) counts.set(a.book_id, (counts.get(a.book_id) ?? 0) + 1);
  }
  let topCount = 0;
  for (const c of counts.values()) topCount = Math.max(topCount, c);
  const winnerBookIds = new Set<number>();
  for (const [bookId, count] of counts) if (count === topCount && topCount > 0) winnerBookIds.add(bookId);

  // Build voter cards in member order so layout is stable across slides
  const byVoter = new Map<number, AnswerWithVoter>(qAnswers.map(a => [a.voter_id, a]));
  const cards: VoterCard[] = members.map(m => {
    const a = byVoter.get(m.id);
    return {
      voter_id: m.id,
      voter_display_name: m.display_name,
      voter_avatar_url: m.avatar_url,
      book_id: a?.book_id ?? null,
      book_title: a?.book_title ?? null,
      book_cover_url: a?.book_cover_url ?? null,
      isWinner: a?.book_id != null && winnerBookIds.has(a.book_id),
    };
  });

  let caption = '';
  if (winnerBookIds.size === 1) {
    const winnerId = Array.from(winnerBookIds)[0];
    const winnerTitle = qAnswers.find(a => a.book_id === winnerId)?.book_title ?? '';
    caption = topCount === members.length
      ? `— unanimous: ${winnerTitle} —`
      : `— ${winnerTitle} takes it, ${topCount} to ${members.length - topCount} —`;
  } else if (winnerBookIds.size > 1) {
    const titles = Array.from(winnerBookIds).map(id =>
      qAnswers.find(a => a.book_id === id)?.book_title ?? '').filter(Boolean);
    caption = `— a tie between ${titles.join(' and ')} —`;
  } else {
    caption = '— no votes cast —';
  }

  return { cards, winnerBookIds, caption };
}

function bookPickSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const { cards, caption } = tallyBookPicks(question, answers, members);
  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · pick a book</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-row">
      ${cards.map(c => `
        <div class="slide-pick ${c.isWinner ? 'is-winner' : ''}">
          <div class="av"><img src="${c.voter_avatar_url}" alt=""></div>
          <div class="name">${escapeHtml(c.voter_display_name)}</div>
          <div class="cover">${c.book_cover_url
            ? `<img src="${c.book_cover_url}" alt="${escapeHtml(c.book_title ?? '')}">`
            : escapeHtml((c.book_title ?? '').toUpperCase())}</div>
          <div class="title-cap">${escapeHtml(c.book_title ?? '—')}</div>
        </div>
      `).join('')}
    </div>
    <div class="slide-caption">${escapeHtml(caption)}</div>
  `;
}
```

- [ ] **Step 2: Splice book-pick slides into `renderSlides`**

In `renderSlides`, replace the `// TODO: ...` comment line with:

```typescript
  // Book-pick reveals (positions 1-9 in standard 2024 ballot)
  for (const q of d.questions.filter(q => q.question_type === 'book_pick')) {
    slides.push(bookPickSlide(q, d.answers, d.members));
  }
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify book reveals render**

`npm run dev`. If you haven't yet, have all 4 members submit ballots (or hand-populate via SQL — see helper script below). The presentation needs answers from multiple members to show interesting reveals.

Quick seed for 3 more members' answers (run after mack has finished his ballot):

```bash
wrangler d1 execute book-club-db --local --command "
-- For each non-mack user and each book_pick question, insert an answer pointing at a random eligible book.
-- Simple version: everyone votes for Solaris (book_id=4) for question 1, etc.
INSERT INTO ballot_answers (question_id, user_id, book_id)
SELECT q.id, u.id, 4
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='book_pick' AND u.username != 'mack'
ON CONFLICT(question_id, user_id) DO NOTHING;
"
```

Visit `/wrapped`. Tap through past intro and stats.

Expected:
- 9 book-pick reveal slides, one per question (positions 1-9)
- Each slide shows 4 voter cards in a row
- Voters who picked Solaris show gold-highlighted (`is-winner`)
- Caption reads "— Solaris takes it, X to Y —" or "— unanimous —"

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: book-pick reveal slides with Layout C and winner highlighting"
```

---

## Task 16: Slide content — member-pick reveals

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Add the member-pick renderer**

Add to `src/pages/wrapped/presentation.ts`, near the book-pick helpers:

```typescript
function memberPickSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const qAnswers = answers.filter(a => a.question_id === question.id);

  const counts = new Map<number, number>();
  for (const a of qAnswers) {
    if (a.target_user_id !== null) counts.set(a.target_user_id, (counts.get(a.target_user_id) ?? 0) + 1);
  }
  let topCount = 0;
  for (const c of counts.values()) topCount = Math.max(topCount, c);
  const winnerIds = new Set<number>();
  for (const [id, count] of counts) if (count === topCount && topCount > 0) winnerIds.add(id);

  const byVoter = new Map<number, AnswerWithVoter>(qAnswers.map(a => [a.voter_id, a]));

  let caption = '';
  if (winnerIds.size === 1) {
    const winnerId = Array.from(winnerIds)[0];
    const winnerName = qAnswers.find(a => a.target_user_id === winnerId)?.target_display_name ?? '';
    caption = topCount === members.length
      ? `— unanimous: ${winnerName} —`
      : `— ${winnerName}, ${topCount} to ${members.length - topCount} —`;
  } else if (winnerIds.size > 1) {
    const names = Array.from(winnerIds).map(id =>
      qAnswers.find(a => a.target_user_id === id)?.target_display_name ?? '').filter(Boolean);
    caption = `— a tie between ${names.join(' and ')} —`;
  } else {
    caption = '— no votes cast —';
  }

  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · pick a member</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-row">
      ${members.map(voter => {
        const a = byVoter.get(voter.id);
        const isWinner = a?.target_user_id != null && winnerIds.has(a.target_user_id);
        return `
          <div class="slide-pick ${isWinner ? 'is-winner' : ''}">
            <div class="av"><img src="${voter.avatar_url}" alt=""></div>
            <div class="name">${escapeHtml(voter.display_name)} says</div>
            <div class="slide-pointed">
              <div class="who-av">${a?.target_avatar_url ? `<img src="${a.target_avatar_url}" alt="">` : ''}</div>
              <div class="who-name">${escapeHtml(a?.target_display_name ?? '—')}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="slide-caption">${escapeHtml(caption)}</div>
  `;
}
```

- [ ] **Step 2: Splice member-pick slides into `renderSlides`**

After the book-pick loop (added in Task 15), add:

```typescript
  // Member-pick reveals
  for (const q of d.questions.filter(q => q.question_type === 'member_pick')) {
    slides.push(memberPickSlide(q, d.answers, d.members));
  }
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify member-pick reveals**

To exercise this, seed member-pick answers via SQL (since you need at least all 4 users' member_picks for the slide to look right):

```bash
wrangler d1 execute book-club-db --local --command "
INSERT INTO ballot_answers (question_id, user_id, target_user_id)
SELECT q.id, u.id,
       CASE u.username
         WHEN 'erik' THEN (SELECT id FROM users WHERE username='mack')
         WHEN 'mack' THEN (SELECT id FROM users WHERE username='haydn')
         WHEN 'haydn' THEN (SELECT id FROM users WHERE username='mack')
         WHEN 'will' THEN (SELECT id FROM users WHERE username='mack')
       END
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='member_pick'
ON CONFLICT(question_id, user_id) DO NOTHING;
"
```

`npm run dev`. Visit `/wrapped`, tap past book-pick reveals.

Expected:
- 2 member-pick reveal slides (Best Book Pick, Hottest Take)
- Each shows 4 voter cards; each card shows whom that voter picked (avatar + name)
- 3 voters point at Mack → 3 cards highlighted gold
- Caption: "— Mack, 3 to 1 —"

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: member-pick reveal slides"
```

---

## Task 17: Slide content — quote cards

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Add the short-text renderer**

Add to `src/pages/wrapped/presentation.ts`:

```typescript
function shortTextSlide(question: BallotQuestion, answers: AnswerWithVoter[], members: BallotMember[]): string {
  const qAnswers = answers.filter(a => a.question_id === question.id);
  const byVoter = new Map<number, string>(qAnswers.map(a => [a.voter_id, a.text_value ?? '']));
  // Word-of-the-year-style entries are short and look better as big words; everything else stays italic sentences.
  const isWordCard = /word of the year/i.test(question.title);
  return `
    <div class="slide-qmeta">Question ${question.position} of 13 · short text</div>
    <h2 class="slide-qtitle">${question.emoji ?? ''} ${escapeHtml(question.title)}</h2>
    <div class="slide-quotes">
      ${members.map(m => {
        const text = byVoter.get(m.id) ?? '—';
        return `
          <div class="slide-quote-cell">
            <div class="who">${escapeHtml(m.display_name)}</div>
            <div class="what ${isWordCard ? 'word' : ''}">${escapeHtml(text)}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
```

- [ ] **Step 2: Splice short-text slides into `renderSlides`**

After the member-pick loop, add:

```typescript
  // Short-text quote cards
  for (const q of d.questions.filter(q => q.question_type === 'short_text')) {
    slides.push(shortTextSlide(q, d.answers, d.members));
  }
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify quote cards render**

Seed short-text answers via SQL:

```bash
wrangler d1 execute book-club-db --local --command "
INSERT INTO ballot_answers (question_id, user_id, text_value)
SELECT q.id, u.id,
       CASE u.username || '|' || q.position
         WHEN 'erik|12' THEN 'He shut his eyes; the sea opened wider.'
         WHEN 'mack|12' THEN 'Memory is a recursive function with no base case.'
         WHEN 'haydn|12' THEN 'I am bone and marrow and stubbornness.'
         WHEN 'will|12' THEN 'The tide remembers the moon.'
         WHEN 'erik|13' THEN 'recursive'
         WHEN 'mack|13' THEN 'unfathomable'
         WHEN 'haydn|13' THEN 'marrow'
         WHEN 'will|13' THEN 'tidal'
       END
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='short_text'
ON CONFLICT(question_id, user_id) DO NOTHING;
"
```

`npm run dev`. Visit `/wrapped`, tap to the short-text slides.

Expected:
- Best Line/Quote slide: 4 cells, each with the member's name and an italic sentence
- Word of the Year slide: 4 cells, big bold words (not italic)

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: quote card slides (Best Line + Word of the Year)"
```

---

## Task 18: Slide content — Ratings Leaderboard

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Add the leaderboard renderer**

Add to `src/pages/wrapped/presentation.ts`:

```typescript
function leaderboardSlide(leaderboard: BookLeaderboardEntry[]): string {
  return `
    <div class="slide-qmeta">— Year in Ratings —</div>
    <h2 class="slide-qtitle">The Leaderboard</h2>
    <div class="slide-lb">
      ${leaderboard.map((entry, i) => `
        <div class="slide-lb-row ${i === 0 ? 'top' : ''}" style="opacity: ${1 - i * 0.05};">
          <div class="rank">${i + 1}</div>
          <div class="name">${escapeHtml(entry.title)}</div>
          <div class="score">${entry.avg_rating > 0 ? entry.avg_rating.toFixed(2) : '—'}</div>
        </div>
      `).join('')}
    </div>
  `;
}
```

- [ ] **Step 2: Splice the leaderboard slide into `renderSlides`**

After the short-text loop, add:

```typescript
  // Leaderboard (only if anyone rated anything)
  if (d.leaderboard.some(e => e.num_ratings > 0)) {
    slides.push(leaderboardSlide(d.leaderboard));
  }
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify leaderboard renders**

Seed ratings so the leaderboard has data:

```bash
wrangler d1 execute book-club-db --local --command "
INSERT INTO book_ratings (book_id, user_id, rating)
SELECT b.id, u.id,
       CASE u.username
         WHEN 'erik' THEN ((b.id * 7) % 5) + 1
         WHEN 'mack' THEN ((b.id * 11) % 5) + 1
         WHEN 'haydn' THEN ((b.id * 13) % 5) + 1
         WHEN 'will' THEN ((b.id * 17) % 5) + 1
       END
FROM books b, users u
WHERE b.status='completed' AND b.read_date LIKE '2024-%'
ON CONFLICT(book_id, user_id) DO NOTHING;
"
```

`npm run dev`. Visit `/wrapped`, tap to the leaderboard slide.

Expected:
- Slide title "The Leaderboard"
- 10 rows, ranked 1-10, with avg ratings (numerical, e.g. "3.50")
- Top row visually distinct (gold accent)
- Rows fade in opacity as rank drops

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: ratings leaderboard slide"
```

---

## Task 19: Slide content — Book of the Year finale

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Add finale renderer**

Add to `src/pages/wrapped/presentation.ts`:

```typescript
function finaleSlide(leaderboard: BookLeaderboardEntry[], members: BallotMember[]): string {
  const winner = leaderboard[0];
  if (!winner || winner.num_ratings === 0) {
    return `<div class="slide-center"><div class="big-title">No Book of the Year yet</div><div class="tag">need ratings to crown a winner</div></div>`;
  }

  const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const ratingByVoter = new Map<number, number>(winner.per_member.map(m => [m.user_id, m.rating]));

  return `
    <section class="slide-finale-content">
      <div class="finale-label">— And the Cliffhanger Club Book of the Year is —</div>
      <h2 class="finale-h">Book of the Year</h2>
      <div class="finale-cover">${winner.cover_url
        ? `<img src="${winner.cover_url}" alt="${escapeHtml(winner.title)}">`
        : `<div>${escapeHtml(winner.title.toUpperCase())}<br><br>${escapeHtml(winner.author)}</div>`}</div>
      <div class="finale-title">${escapeHtml(winner.title)}</div>
      <div class="finale-author">${escapeHtml(winner.author)}${winner.year_published ? ` · ${winner.year_published}` : ''}</div>
      <div class="finale-rating">★ ${winner.avg_rating.toFixed(2)}</div>
      <div class="finale-per-member">
        ${members.map(m => {
          const r = ratingByVoter.get(m.id);
          return `
            <div class="cell">
              <div class="who">${escapeHtml(m.display_name)}</div>
              <div class="stars-sm">${r ? stars(r) : '— · —'}</div>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}
```

- [ ] **Step 2: Splice finale into `renderSlides` (before the outro)**

In `renderSlides`, find the outro push and replace the lead-up so finale comes just before outro:

```typescript
  // Finale: Book of the Year (highest average rating)
  if (d.leaderboard.length > 0 && d.leaderboard[0].num_ratings > 0) {
    // Mark this slide as finale so it picks up the gold gradient via CSS.
    slides.push(`<div class="slide-finale-inner">${finaleSlide(d.leaderboard, d.members)}</div>`);
  }

  // Outro (existing push remains)
```

Now we need the finale slide to actually use the `.slide-finale` background. The cleanest path: in `presentationPage`, when rendering each `<section>`, check if the HTML contains `slide-finale-inner` and add the `slide-finale` class to the section. Update the section rendering:

```typescript
    ${slides.map((html, i) => {
      const extra = html.includes('slide-finale-inner') ? ' slide-finale' : '';
      return `<section class="wrapped-slide${extra} ${i === 0 ? 'is-active' : ''}" data-index="${i}">${html}</section>`;
    }).join('')}
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 4: Verify finale renders**

`npm run dev`. Visit `/wrapped`, tap to the second-to-last slide (after the leaderboard).

Expected:
- Background switches to gold gradient
- Title: "Book of the Year"
- Large book cover (or placeholder) in center
- Title + author + year
- Big "★ 4.20" (or whatever avg) under the cover
- 4 member cells showing each person's star rating

Next slide is the outro on parchment background.

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: Book of the Year finale slide"
```

---

## Task 20: Mobile notice for /wrapped

**Files:**
- Modify: `src/pages/wrapped/presentation.ts`

- [ ] **Step 1: Inject the mobile detection + bypass**

The presentation works on mobile but is designed for desktop. Show a notice with a "view anyway" link.

In `src/pages/wrapped/presentation.ts`, inside `presentationPage`, add a small `<div>` notice at the top of the page that's only visible on small screens unless the URL contains `?force=1`:

Change the opening `<body>` to:

```typescript
<body>
  ${`
  <div class="wrapped-mobile-notice" id="mobile-notice">
    <h2>This is the group reveal</h2>
    <p>It's designed for desktop — open this URL on a laptop and project for the whole club.</p>
    <p><a href="?force=1">View on this device anyway →</a></p>
  </div>
  `}
  <style>
    @media (min-width: 721px) { #mobile-notice { display: none; } }
    @media (max-width: 720px) { .wrapped-stage { display: none; } }
  </style>
```

Then, near the end of the page, when `?force=1` is present, suppress both CSS rules:

Pass `force` flag into `presentationPage` by extending the data interface. Simpler approach without breaking signatures: read the URL via inline JS and toggle. Add this at the END of the `<script>` block (before the closing IIFE parenthesis):

```javascript
      if (new URLSearchParams(window.location.search).get('force') === '1') {
        var n = document.getElementById('mobile-notice');
        if (n) n.style.display = 'none';
        document.querySelector('.wrapped-stage').style.display = 'block';
      }
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify mobile behavior**

`npm run dev`. Open browser dev tools and toggle device emulation to iPhone. Visit `/wrapped`.

Expected:
- Mobile-friendly notice shown
- Tap "View on this device anyway →"
- URL becomes `/wrapped?force=1`
- Notice hidden, presentation slides visible

Toggle back to desktop. Reload `/wrapped`.

Expected: notice hidden by default media query, slides visible.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/pages/wrapped/presentation.ts
git commit -m "feat: mobile notice for /wrapped with view-anyway escape hatch"
```

---

## Task 21: Dashboard CTA wiring

**Files:**
- Modify: `src/pages/dashboard.ts`

- [ ] **Step 1: Update dashboard cards for the new ballot/reveal flow**

Open `src/pages/dashboard.ts`. The file currently has 3 feature cards: "Our Books", "Year in Review" (linking to `/wrapped/questions`), and "2024 Wrapped" (linking to `/wrapped`). Replace the entire `<div class="dashboard-grid">` block with this updated version:

```typescript
    <div class="dashboard-grid">
      <a href="/books" class="feature-card">
        <div class="feature-icon">📖</div>
        <div class="feature-title">Our Books</div>
        <div class="feature-desc">Browse the books we've read and are planning to read together.</div>
        <span class="feature-badge">Browse</span>
      </a>

      <a href="/wrapped/ballot" class="feature-card">
        <div class="feature-icon">📋</div>
        <div class="feature-title">Wrapped Ballot</div>
        <div class="feature-desc">Vote on this year's superlatives and rate every book we read.</div>
        <span class="feature-badge">Fill out</span>
      </a>

      <a href="/wrapped" class="feature-card">
        <div class="feature-icon">🎬</div>
        <div class="feature-title">2024 Wrapped</div>
        <div class="feature-desc">${wrappedUnlocked ? 'The reveal is live — open on a laptop for the full effect.' : 'The group reveal will be unlocked when the club is ready.'}</div>
        <span class="feature-badge ${wrappedUnlocked ? '' : 'locked'}">${wrappedUnlocked ? 'Watch' : 'Coming Soon'}</span>
      </a>

      ${isAdmin ? `
      <a href="/admin/wrapped" class="feature-card">
        <div class="feature-icon">⚙️</div>
        <div class="feature-title">Wrapped Admin</div>
        <div class="feature-desc">Manage the year, open the ballot, and unlock the reveal.</div>
        <span class="feature-badge">Manage</span>
      </a>
      ` : ''}
    </div>
```

Note: the admin card now links directly to `/admin/wrapped` since that's the only admin panel that matters.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`

Expected: no errors.

- [ ] **Step 3: Verify dashboard links**

`npm run dev`. Visit `/`.

Expected:
- A CTA link to fill out the ballot (when reveal locked) or watch the reveal (when unlocked).
- Clicking the CTA goes to `/wrapped/ballot` or `/wrapped` respectively.

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/pages/dashboard.ts
git commit -m "chore: dashboard CTA wiring for new ballot/reveal flow"
```

---

## Task 22: End-to-end verification

**Files:** none (verification only)

- [ ] **Step 1: Reset DB to a clean state**

```bash
npm run db:init
```

- [ ] **Step 2: Set ballot open**

Log in as `mack` (password `mack`) at `http://localhost:8787/login` (run `npm run dev` first). Visit `/admin/wrapped`. Click "Open ballot".

- [ ] **Step 3: Complete mack's ballot end-to-end via the UI**

Visit `/wrapped/ballot`. Answer all 13 questions and rate all 10 books. Submit.

Expected: "✓ Ballot submitted" page; `/admin/wrapped` shows mack as submitted.

- [ ] **Step 4: Seed answers for the other 3 members via SQL**

```bash
wrangler d1 execute book-club-db --local --command "
-- Book picks: everyone except mack votes for Solaris (id=4) for q1, Lamb (id=2) for others (just to make data interesting)
INSERT INTO ballot_answers (question_id, user_id, book_id)
SELECT q.id, u.id, CASE q.position WHEN 1 THEN 4 WHEN 2 THEN 2 WHEN 3 THEN 5 WHEN 4 THEN 10 WHEN 5 THEN 4 WHEN 6 THEN 2 WHEN 7 THEN 3 WHEN 8 THEN 6 WHEN 9 THEN 4 END
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='book_pick' AND u.username != 'mack'
ON CONFLICT(question_id, user_id) DO NOTHING;

-- Member picks: votes go to mack for hottest take, haydn for best pick (or whatever)
INSERT INTO ballot_answers (question_id, user_id, target_user_id)
SELECT q.id, u.id,
  CASE u.username || '|' || q.position
    WHEN 'erik|10' THEN (SELECT id FROM users WHERE username='haydn')
    WHEN 'haydn|10' THEN (SELECT id FROM users WHERE username='erik')
    WHEN 'will|10' THEN (SELECT id FROM users WHERE username='haydn')
    WHEN 'erik|11' THEN (SELECT id FROM users WHERE username='mack')
    WHEN 'haydn|11' THEN (SELECT id FROM users WHERE username='mack')
    WHEN 'will|11' THEN (SELECT id FROM users WHERE username='will')
  END
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='member_pick' AND u.username != 'mack'
ON CONFLICT(question_id, user_id) DO NOTHING;

-- Short text
INSERT INTO ballot_answers (question_id, user_id, text_value)
SELECT q.id, u.id, 'sample text for ' || u.username || ' q' || q.position
FROM ballot_questions q, users u
WHERE q.year=2024 AND q.question_type='short_text' AND u.username != 'mack'
ON CONFLICT(question_id, user_id) DO NOTHING;

-- Ratings: deterministic per (user, book)
INSERT INTO book_ratings (book_id, user_id, rating)
SELECT b.id, u.id, ((b.id + (SELECT length(u.username))) % 5) + 1
FROM books b, users u
WHERE b.status='completed' AND b.read_date LIKE '2024-%' AND u.username != 'mack'
ON CONFLICT(book_id, user_id) DO NOTHING;

-- Submissions
INSERT INTO ballot_submissions (user_id, year)
SELECT id, 2024 FROM users WHERE username != 'mack'
ON CONFLICT(user_id, year) DO NOTHING;
"
```

- [ ] **Step 5: Unlock the reveal**

In the UI: `/admin/wrapped` → "Unlock reveal".

- [ ] **Step 6: Play the reveal**

Visit `/wrapped`. Tap through all slides:

Expected:
- Slide 1: Intro
- Slides 2-4: Stat slides (10 books, year range, distinct authors)
- Slides 5-13: 9 book-pick reveals — each shows 4 voter cards, winners gold
- Slides 14-15: 2 member-pick reveals
- Slides 16-17: 2 quote cards (Best Line + Word of Year)
- Slide 18: Ratings Leaderboard (10 rows)
- Slide 19: Book of the Year finale (gold background)
- Slide 20: Outro

Verify:
- Keyboard nav (Space, ←, →, Esc) works
- Click anywhere advances
- No JS errors in the browser console

- [ ] **Step 7: Smoke-test the locked + closed states**

Lock the reveal in `/admin/wrapped`. Visit `/wrapped`.

Expected: locked page with link to ballot.

Close the ballot in `/admin/wrapped`. Log out and log in as `erik`. Visit `/wrapped/ballot`.

Expected: "The ballot isn't open yet" page.

Re-open ballot. As erik, visit `/wrapped/ballot`.

Expected: ballot at step 1 with all 13 questions to answer. (Even though we seeded answers via SQL, but did NOT seed a submission for erik in earlier… actually we did seed all non-mack submissions in step 4. So erik should see the "✓ Ballot submitted" page.)

To verify the resume-at-last-unanswered logic, manually clear erik's submission:

```bash
wrangler d1 execute book-club-db --local --command "DELETE FROM ballot_submissions WHERE user_id=(SELECT id FROM users WHERE username='erik');"
```

Reload `/wrapped/ballot` as erik. Expected: ballot resumes at the rating screen (step 14) because all questions were answered for erik in step 4 above, but ratings exist too — so should be at "✓ submitted" no… wait, erik's submission row is now gone but all answers and ratings exist, so it resumes at step 14 (final) with all books rated, Submit button enabled. Click Submit → "✓ Ballot submitted".

Stop the dev server.

- [ ] **Step 8: Final commit (if any cosmetic fixes were made during verification)**

If you tweaked anything during testing:

```bash
git add -p   # interactively stage real fixes (don't blanket -A)
git commit -m "chore: end-to-end verification fixes"
```

If nothing changed, no commit needed.

---

## Self-review checklist for the implementer

Before declaring done, confirm:

- [ ] `npx tsc --noEmit` is clean.
- [ ] All 22 tasks above have been committed.
- [ ] `/wrapped/ballot` works on a phone-sized viewport (use Chrome devtools device emulation).
- [ ] `/wrapped` plays cleanly on desktop with all slide types present.
- [ ] The admin panel can toggle year, ballot-open, and reveal-unlocked independently.
- [ ] Submitted ballots cannot be edited (POSTing to `/wrapped/ballot/answer` after submission returns a redirect, not an update).
- [ ] No references to the old `questions`/`answers` tables remain (`grep -r "from 'questions'\|FROM questions\b\|FROM answers\b" src/` returns nothing).
- [ ] Book of the Year finale correctly highlights the highest-avg book.

## What this plan does NOT cover

- Adding `cover_url` values for existing books. The mockups assume placeholder boxes — covers can be added in a separate task.
- Editing ballot questions through the admin UI. The 2024 questions are seeded; future years need either a question-editor or another seed update.
- Animation polish beyond the basic CSS stagger.
- Tests (no test framework is set up in this repo; adding one is out of scope).
