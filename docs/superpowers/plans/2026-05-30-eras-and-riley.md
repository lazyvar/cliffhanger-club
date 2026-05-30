# Member Eras, Riley & Reader Eligibility — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Riley as a club member, model reading "eras" that determine which members read which books, add three Pre-Erik books plus Riley's upcoming pick, group the book list by era, and exclude Riley from the finished 2026 Wrapped while archiving it.

**Architecture:** A normalized `eras` table plus a `users.era_joined` ordinal and `books.era_id` FK. Readership is derived (`era_joined <= book's era ordinal`) rather than stored per-book. Server-rendered Hono routes and `db.ts`/`db-wrapped.ts` query functions are updated to consume eras; a SQL migration mutates the live D1 database and `schema.sql`/`seed.sql` are updated for fresh inits.

**Tech Stack:** TypeScript, Hono, Cloudflare Workers, D1 (SQLite via `wrangler d1 execute`). **No test framework exists in this repo** — verification is `npx tsc --noEmit`, applying SQL to the local D1 and querying it back, and `curl` against `npm run dev`. Do not introduce a test runner.

**Spec:** `docs/superpowers/specs/2026-05-30-eras-and-riley-design.md`

**Reference data (use verbatim):**
- Riley: `username='riley'`, `display_name='Riley'`, `avatar_url='/images/riley.png'`, `era_joined=3`, `password_hash='40733e204dada308aaee92b09216251e526e217330682849d3a2c49ed344d4d1'` (SHA-256 of `riley:riley`).
- Eras: `(1,'Pre-Erik Era',1)`, `(2,'Pre-Riley Era',2)`, `(3,'Current Era',3)`.
- `era_joined` for existing users: erik=2, mack=1, haydn=1, will=1.
- New books (next ids 13–16): see Task 2 table.
- Covers already downloaded to `public/images/covers/`: `the-way-of-kings.jpg`, `glorious-exploits.jpg`, `fahrenheit-451.jpg`, `lightbreakers.jpg`.

---

## File map

- **Create** `migrations/005_eras_and_riley.sql` — live-DB migration (idempotent-ish, additive; never deletes ballot data).
- **Modify** `schema.sql` — add `eras` table, `users.era_joined`, `books.era_id`, `ballot_locked` setting seed.
- **Modify** `seed.sql` — seed eras, Riley, `era_joined`, `era_id` on books, the 4 new books.
- **Modify** `src/db.ts` — era fields on `Book`/`BookWithUser`; era-aware `getBooks`, `getBookById`, `getBookOrderNumber`, `getRatingsForBook`, `isUserInBookEra` (new).
- **Modify** `src/db-wrapped.ts` — era-scope `getAllBallotMembers`, `getAllSubmissionStatus`; add `isBallotLocked`.
- **Modify** `src/index.ts` — `/books` era grouping + completed count; era guard on `POST /books/:id/rating`; lock guard on `POST /admin/wrapped/ballot-open`; pass `ballotLocked` to admin page.
- **Modify** `src/pages/wrapped/admin.ts` — archived/locked ballot card.
- **Modify** `src/styles.ts` — `.books-era-divider` and `.book-row--next` styles.

---

## Task 1: Migration + schema/seed for eras and Riley

**Files:**
- Create: `migrations/005_eras_and_riley.sql`
- Modify: `schema.sql`, `seed.sql`

- [ ] **Step 1: Write the migration file**

Create `migrations/005_eras_and_riley.sql`:

```sql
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
```

- [ ] **Step 2: Apply the migration to the local D1 database**

Run:
```bash
npx wrangler d1 execute book-club-db --local --file=./migrations/005_eras_and_riley.sql
```
Expected: success, multiple statements executed, no errors. (If the local DB has not been initialized yet, run `npm run db:init` first — but that runs the OLD schema/seed; prefer Step 6 below for a clean rebuild. For an already-seeded local DB, the migration is the right path.)

- [ ] **Step 3: Verify the data landed**

Run:
```bash
npx wrangler d1 execute book-club-db --local --command "SELECT id,username,era_joined FROM users ORDER BY id;"
npx wrangler d1 execute book-club-db --local --command "SELECT id,title,era_id,status FROM books ORDER BY era_id, id;"
npx wrangler d1 execute book-club-db --local --command "SELECT * FROM eras ORDER BY ordinal;"
npx wrangler d1 execute book-club-db --local --command "SELECT key,value FROM settings WHERE key IN ('ballot_open','ballot_locked');"
```
Expected: 5 users (riley era_joined=3, erik=2, others=1); 16 books (13–15 era_id=1 completed, 16 era_id=3 upcoming, 1–12 era_id=2); 3 eras; `ballot_open=false`, `ballot_locked=true`.

- [ ] **Step 4: Update `schema.sql`**

After the `users` table definition, add the `era_joined` column to the CREATE TABLE (so a fresh init has it). Change the `users` block in `schema.sql` to:

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '/avatars/default.jpg',
  era_joined INTEGER
);
```

Add an `eras` table immediately after the `users` table block:

```sql
-- Reading eras (membership periods). ordinal 1 = oldest.
CREATE TABLE eras (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  ordinal INTEGER NOT NULL UNIQUE
);
```

Add `era_id` to the `books` CREATE TABLE — change its block in `schema.sql` to:

```sql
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
```

Add the `ballot_locked` seed next to the existing settings inserts at the bottom of `schema.sql`:

```sql
INSERT INTO settings (key, value) VALUES ('ballot_locked', 'true');
```

- [ ] **Step 5: Update `seed.sql`**

Replace the users INSERT to include `era_joined` and Riley:

```sql
INSERT INTO users (username, password_hash, display_name, avatar_url, era_joined) VALUES
  ('erik',  '1576be387e9e677a351b6089e999e439b8be179d5d22f2bc8619bdcf76fe5b6b', 'Erik',  '/images/erik.png',  2),
  ('mack',  '7241bebc5cb5555ef630f68eb793854fda93fda31bdab917bfdbe960346654d7', 'Mack',  '/images/mack.png',  1),
  ('haydn', 'a321d8ba77107e7e0f497ab25cb18bc776b2166574836a94928b03507e76cb6d', 'Haydn', '/images/haydn.png', 1),
  ('will',  '708268c0d22e960bc42096f3113b12481643c7d4feaab54c6858f378af762e5c', 'Will',  '/images/will.png',  1),
  ('riley', '40733e204dada308aaee92b09216251e526e217330682849d3a2c49ed344d4d1', 'Riley', '/images/riley.png', 3);
```

Add an eras INSERT immediately before the books INSERT:

```sql
-- Reading eras
INSERT INTO eras (id, name, ordinal) VALUES
  (1, 'Pre-Erik Era', 1),
  (2, 'Pre-Riley Era', 2),
  (3, 'Current Era', 3);
```

Replace the books INSERT so every row has `era_id` and the 4 new books are present. The existing 12 keep their order (era 2); the 3 Pre-Erik books are era 1; Lightbreakers is era 3. Use explicit `era_id` as the last column:

```sql
INSERT INTO books (title, author, cover_url, added_by, status, read_date, year_published, era_id) VALUES
  ('We Were Eight Years in Power', 'Ta-Nehisi Coates', '/images/covers/we-were-eight-years-in-power.jpg', 3, 'completed', '2026-01-15', 2017, 2),
  ('Lamb', 'Christopher Moore', '/images/covers/lamb.jpg', 1, 'completed', '2026-02-15', 2002, 2),
  ('The Fisherman', 'John Langan', '/images/covers/the-fisherman.jpg', 4, 'completed', '2026-03-15', 2016, 2),
  ('Solaris', 'Stanisław Lem', '/images/covers/solaris.jpg', 2, 'completed', '2026-04-15', 1961, 2),
  ('Notes from Underground', 'Fyodor Dostoevsky', '/images/covers/notes-from-underground.jpg', 3, 'completed', '2026-05-15', 1864, 2),
  ('Kitchen Confidential', 'Anthony Bourdain', '/images/covers/kitchen-confidential.jpg', 1, 'completed', '2026-06-15', 2000, 2),
  ('The Brief and Frightening Reign of Phil', 'George Saunders', '/images/covers/the-brief-and-frightening-reign-of-phil.jpg', 4, 'completed', '2026-07-15', 2005, 2),
  ('If on a Winter''s Night a Traveler', 'Italo Calvino', '/images/covers/if-on-a-winters-night-a-traveler.jpg', 2, 'completed', '2026-08-15', 1979, 2),
  ('Wuthering Heights', 'Emily Brontë', '/images/covers/wuthering-heights.jpg', 3, 'completed', '2026-09-15', 1847, 2),
  ('There Is No Antimemetics Division', 'qntm', '/images/covers/there-is-no-antimemetics-division.jpg', 1, 'completed', '2026-10-15', 2021, 2),
  ('The Lathe of Heaven', 'Ursula K. Le Guin', '/images/covers/the-lathe-of-heaven.jpg', 4, 'completed', '2026-11-15', 1971, 2),
  ('Martyr!', 'Kaveh Akbar', '/images/covers/martyr.jpg', 2, 'completed', '2026-12-15', 2024, 2),
  ('The Way of Kings', 'Brandon Sanderson', '/images/covers/the-way-of-kings.jpg', 3, 'completed', NULL, 2010, 1),
  ('Glorious Exploits', 'Ferdia Lennon', '/images/covers/glorious-exploits.jpg', 2, 'completed', NULL, 2024, 1),
  ('Fahrenheit 451', 'Ray Bradbury', '/images/covers/fahrenheit-451.jpg', 4, 'completed', NULL, 1953, 1),
  ('Lightbreakers: A Novel', 'Aja Gabel', '/images/covers/lightbreakers.jpg', 5, 'upcoming', NULL, 2025, 3);
```

Add the `ballot_locked` setting near the bottom (the settings seed lives in `schema.sql`, but if `seed.sql` sets ballot flags, add it there too; if not, skip — schema.sql Step 4 covers fresh init). Verify by reading the file: only add if other `settings` inserts exist in `seed.sql`.

- [ ] **Step 6: Verify a fresh init reproduces the state (throwaway check)**

Run against a temp local rebuild is risky on the working DB; instead just sanity-check SQL parses by re-running the seed against the already-migrated local DB is NOT safe (duplicate ids). Skip destructive rebuild. Instead verify the files are valid SQL by dry-reading them. (The migration in Step 2 already proved the live path.)

- [ ] **Step 7: Commit**

```bash
git add migrations/005_eras_and_riley.sql schema.sql seed.sql
git commit -m "feat(db): add eras, Riley, Pre-Erik books; archive 2026 ballot"
```

---

## Task 2: `db.ts` — era fields and era-aware queries

**Files:**
- Modify: `src/db.ts`

- [ ] **Step 1: Extend the `Book` and `BookWithUser` interfaces**

In `src/db.ts`, change the `Book` interface to add era fields, and `BookWithUser` to carry the era name/ordinal:

```typescript
export interface Book {
  id: number;
  title: string;
  author: string;
  cover_url: string | null;
  added_by: number;
  read_date: string | null;
  status: string;
  created_at: string;
  era_id: number | null;
}

export interface BookWithUser extends Book {
  added_by_name: string;
  added_by_avatar: string;
  era_name: string | null;
  era_ordinal: number | null;
}
```

- [ ] **Step 2: Make `getBooks` join eras and order by era**

Replace the `getBooks` body query with:

```typescript
export async function getBooks(db: D1Database): Promise<BookWithUser[]> {
  const result = await db.prepare(`
    SELECT b.*, u.display_name as added_by_name, u.avatar_url as added_by_avatar,
           e.name as era_name, e.ordinal as era_ordinal
    FROM books b
    JOIN users u ON u.id = b.added_by
    LEFT JOIN eras e ON e.id = b.era_id
    ORDER BY e.ordinal DESC, b.id DESC
  `).all<BookWithUser>();
  return result.results || [];
}
```

- [ ] **Step 3: Make `getBookById` include era fields**

Replace the `getBookById` query with:

```typescript
export async function getBookById(db: D1Database, id: number): Promise<BookWithUser | null> {
  const result = await db.prepare(`
    SELECT b.*, u.display_name as added_by_name, u.avatar_url as added_by_avatar,
           e.name as era_name, e.ordinal as era_ordinal
    FROM books b
    JOIN users u ON u.id = b.added_by
    LEFT JOIN eras e ON e.id = b.era_id
    WHERE b.id = ?
  `).bind(id).first<BookWithUser>();
  return result || null;
}
```

- [ ] **Step 4: Make `getBookOrderNumber` era-aware over completed books**

A book's "No." is its rank among **completed** books in `(era ordinal, id)` ascending order. Upcoming books return 0 (rendered as no number). Replace the function with:

```typescript
// Catalog number = position among completed books in chronological
// (era ordinal, id) order; 1 = oldest. Non-completed books return 0.
export async function getBookOrderNumber(db: D1Database, bookId: number): Promise<number> {
  const target = await db.prepare(`
    SELECT b.status, b.id, COALESCE(e.ordinal, 0) AS ord
    FROM books b LEFT JOIN eras e ON e.id = b.era_id
    WHERE b.id = ?
  `).bind(bookId).first<{ status: string; id: number; ord: number }>();
  if (!target || target.status !== 'completed') return 0;
  const row = await db.prepare(`
    SELECT COUNT(*) AS n
    FROM books b LEFT JOIN eras e ON e.id = b.era_id
    WHERE b.status = 'completed'
      AND ( COALESCE(e.ordinal, 0) < ? OR (COALESCE(e.ordinal, 0) = ? AND b.id <= ?) )
  `).bind(target.ord, target.ord, target.id).first<{ n: number }>();
  return row?.n ?? 0;
}
```

- [ ] **Step 5: Make `getRatingsForBook` return only the book's era members**

Replace the function with:

```typescript
// Members who read this book (era_joined <= book's era ordinal), each with their
// rating (null if unrated). Drives the verdicts UI so non-readers never appear.
export async function getRatingsForBook(db: D1Database, bookId: number): Promise<MemberRating[]> {
  const result = await db.prepare(`
    SELECT u.id as user_id, u.username, u.display_name, u.avatar_url, r.rating
    FROM books bk
    JOIN eras e ON e.id = bk.era_id
    JOIN users u ON u.era_joined <= e.ordinal
    LEFT JOIN book_ratings r ON r.user_id = u.id AND r.book_id = bk.id
    WHERE bk.id = ?
    ORDER BY u.display_name
  `).bind(bookId).all<MemberRating>();
  return result.results || [];
}
```

- [ ] **Step 6: Add `isUserInBookEra` (used to guard rating writes)**

Add a new function (place it after `getRatingsForBook`):

```typescript
// True if the user had joined by the time of this book's era (i.e. read it).
export async function isUserInBookEra(db: D1Database, bookId: number, userId: number): Promise<boolean> {
  const row = await db.prepare(`
    SELECT 1 AS ok
    FROM books bk
    JOIN eras e ON e.id = bk.era_id
    JOIN users u ON u.id = ?
    WHERE bk.id = ? AND u.era_joined <= e.ordinal
  `).bind(userId, bookId).first<{ ok: number }>();
  return !!row;
}
```

- [ ] **Step 7: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS (no errors). If errors reference `era_id`/`era_name` on a `Book` literal elsewhere, fix the consumer in the task that owns it.

- [ ] **Step 8: Commit**

```bash
git add src/db.ts
git commit -m "feat(db): era fields, era-aware ordering, era-scoped ratings"
```

---

## Task 3: `db-wrapped.ts` — exclude Riley from 2026, ballot lock

**Files:**
- Modify: `src/db-wrapped.ts`

- [ ] **Step 1: Era-scope `getAllBallotMembers` to the wrapped year**

Members of a wrapped year = those who had joined by that year's era (the highest era ordinal among the year's completed/eligible books). Replace `getAllBallotMembers` with a year-scoped version:

```typescript
export async function getAllBallotMembers(db: D1Database, year: number): Promise<BallotMember[]> {
  const result = await db.prepare(`
    SELECT id, username, display_name, avatar_url
    FROM users
    WHERE COALESCE(era_joined, 1) <= (
      SELECT COALESCE(MAX(e.ordinal), 999)
      FROM books b JOIN eras e ON e.id = b.era_id
      WHERE b.status = 'completed' AND b.read_date LIKE ? || '-%'
    )
    ORDER BY display_name
  `).bind(String(year)).all<BallotMember>();
  return result.results ?? [];
}
```

- [ ] **Step 2: Era-scope `getAllSubmissionStatus` the same way**

Replace the query in `getAllSubmissionStatus` with one that filters `users` to the year's members:

```typescript
export async function getAllSubmissionStatus(db: D1Database, year: number): Promise<SubmissionStatus[]> {
  const result = await db.prepare(`
    SELECT u.id AS user_id, u.username, u.display_name, u.avatar_url,
           CASE WHEN s.user_id IS NULL THEN 0 ELSE 1 END AS submitted_int
    FROM users u
    LEFT JOIN ballot_submissions s ON s.user_id = u.id AND s.year = ?
    WHERE COALESCE(u.era_joined, 1) <= (
      SELECT COALESCE(MAX(e.ordinal), 999)
      FROM books b JOIN eras e ON e.id = b.era_id
      WHERE b.status = 'completed' AND b.read_date LIKE ? || '-%'
    )
    ORDER BY u.display_name
  `).bind(year, String(year)).all<{ user_id: number; username: string; display_name: string; avatar_url: string; submitted_int: number }>();
  return (result.results ?? []).map(r => ({
    user_id: r.user_id,
    username: r.username,
    display_name: r.display_name,
    avatar_url: r.avatar_url,
    submitted: r.submitted_int === 1,
  }));
}
```

- [ ] **Step 3: Add `isBallotLocked`**

Add next to `isBallotOpen`:

```typescript
export const SETTING_BALLOT_LOCKED = 'ballot_locked';

export async function isBallotLocked(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_BALLOT_LOCKED).first<{ value: string }>();
  return row?.value === 'true';
}
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: errors at the two `getAllBallotMembers(c.env.DB)` call sites in `src/index.ts` (now needs `year`). These are fixed in Task 4. If any OTHER errors appear, fix them here.

- [ ] **Step 5: Commit**

```bash
git add src/db-wrapped.ts
git commit -m "feat(wrapped): scope ballot members to era, add ballot lock helper"
```

---

## Task 4: `index.ts` — book list eras, rating guard, ballot lock, admin wiring

**Files:**
- Modify: `src/index.ts`

- [ ] **Step 1: Update the two `getAllBallotMembers` call sites to pass `year`**

In `src/index.ts`, the `/wrapped` route (around line 417) and `/wrapped/ballot` route (around line 443) call `getAllBallotMembers(c.env.DB)`. Both already have `year` in scope (`const year = await getWrappedYear(...)`). Change both calls to:

```typescript
getAllBallotMembers(c.env.DB, year),
```

(In `/wrapped`, `year` is assigned just before the `Promise.all`; confirm it is in scope — it is, at line ~412. In `/wrapped/ballot`, `year` is at line ~428.)

- [ ] **Step 2: Rewrite the `/books` list to group by era with dividers and a completed-only count**

Replace the `<div class="page-header">…</div>` and `<div class="books-list">…</div>` block inside the `/books` route (lines ~149–184) with era-grouped rendering. Insert this computation just after `const books = await getBooks(c.env.DB);`:

```typescript
  const completedCount = books.filter(b => b.status === 'completed').length;
  // Number completed books oldest→newest (No 01 = oldest). getBooks is ordered
  // era.ordinal DESC, id DESC, so iterating in reverse gives ascending chrono.
  const orderByBookId = new Map<number, number>();
  let n = 0;
  for (let i = books.length - 1; i >= 0; i--) {
    if (books[i].status === 'completed') { n += 1; orderByBookId.set(books[i].id, n); }
  }
```

Then render groups. Replace the page-header `<p>` and the entire `books-list` block with:

```typescript
    <div class="page-header">
      <h1>Our Books</h1>
      <p>${completedCount} books read together</p>
    </div>

    <div class="books-list">
      ${books.map((book, i) => {
        const prev = books[i - 1];
        const showDivider = i === 0 || (prev && prev.era_ordinal !== book.era_ordinal);
        const divider = showDivider && book.era_name
          ? `<div class="books-era-divider"><span>${book.era_name}</span></div>`
          : '';
        const orderNum = orderByBookId.get(book.id);
        const isNext = book.status !== 'completed';
        return `
        ${divider}
        <article class="book-row${isNext ? ' book-row--next' : ''}">
          <div class="book-row-stamp" aria-hidden="true">
            ${isNext
              ? `<span class="book-row-stamp-next">Next</span>`
              : `<span class="book-row-stamp-no">N<sup>o</sup></span>
                 <span class="book-row-stamp-num">${String(orderNum).padStart(2, '0')}</span>`}
          </div>
          <a href="/books/${book.id}" class="book-row-main" aria-label="${book.title} by ${book.author}">
            <div class="book-row-cover">
              ${book.cover_url
                ? `<img src="${book.cover_url}" alt="" class="book-row-cover-img" loading="lazy">`
                : `<div class="book-row-cover-placeholder">${book.title.charAt(0)}</div>`}
            </div>
            <div class="book-row-info">
              <div class="book-title">${book.title}</div>
              <div class="book-author">${book.author}</div>
            </div>
          </a>
          <a href="/profile/${book.added_by_name.toLowerCase()}" class="book-row-picker">
            <img src="${book.added_by_avatar}" alt="${book.added_by_name}" class="book-row-picker-avatar">
            <div class="book-row-picker-meta">
              <span class="book-row-picker-label">picked by</span>
              <span class="book-row-picker-name">${book.added_by_name}</span>
            </div>
          </a>
        </article>
      `;
      }).join('')}
    </div>
```

- [ ] **Step 3: Guard `POST /books/:id/rating` against non-era members**

In the rating POST route (lines ~318–331), import `isUserInBookEra` (add to the existing `./db` import) and add a guard before writing. Replace the route body with:

```typescript
app.post('/books/:id/rating', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const bookId = parseInt(c.req.param('id'));
  const body = await c.req.parseBody();
  const rating = parseInt(String(body.rating ?? ''));

  // Only members who read the book (its era) may rate it.
  if (!(await isUserInBookEra(c.env.DB, bookId, user.id))) {
    return c.redirect(`/books/${bookId}`);
  }

  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
    await setBookRating(c.env.DB, bookId, user.id, rating);
  } else if (rating === 0) {
    await clearBookRating(c.env.DB, bookId, user.id);
  }

  return c.redirect(`/books/${bookId}`);
});
```

Ensure `isUserInBookEra` is added to the `import { … } from './db'` statement at the top of `src/index.ts`.

- [ ] **Step 4: Lock guard on `POST /admin/wrapped/ballot-open` + pass lock to admin page**

Add `isBallotLocked` to the `./db-wrapped` import. Change the admin GET route (line ~569) to fetch the lock and pass it to the page:

```typescript
app.get('/admin/wrapped', requireAuth(), requireAdmin(), async (c) => {
  const user = c.get('user')!;
  const [year, ballotOpen, revealUnlocked, ballotLocked] = await Promise.all([
    getWrappedYear(c.env.DB),
    isBallotOpen(c.env.DB),
    isRevealUnlocked(c.env.DB),
    isBallotLocked(c.env.DB),
  ]);
  const status = await getAllSubmissionStatus(c.env.DB, year);
  return c.html(wrappedAdminPage(user, year, ballotOpen, revealUnlocked, status, ballotLocked));
});
```

Change the ballot-open POST route (line ~580) to refuse when locked:

```typescript
app.post('/admin/wrapped/ballot-open', requireAuth(), requireAdmin(), async (c) => {
  if (await isBallotLocked(c.env.DB)) {
    return c.redirect('/admin/wrapped');
  }
  const body = await c.req.parseBody();
  await setBallotOpen(c.env.DB, String(body.open ?? '') === 'true');
  return c.redirect('/admin/wrapped');
});
```

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: one remaining error — `wrappedAdminPage` called with 6 args but defined with 5. Fixed in Task 5.

- [ ] **Step 6: Commit**

```bash
git add src/index.ts
git commit -m "feat: era-grouped book list, rating era guard, ballot lock wiring"
```

---

## Task 5: Admin page archived state

**Files:**
- Modify: `src/pages/wrapped/admin.ts`

- [ ] **Step 1: Add the `ballotLocked` param and render an archived card**

Change the `wrappedAdminPage` signature to accept `ballotLocked` and render the Ballot card differently when locked. Update the signature:

```typescript
export function wrappedAdminPage(
  user: User,
  year: number,
  ballotOpen: boolean,
  revealUnlocked: boolean,
  status: SubmissionStatus[],
  ballotLocked: boolean,
): string {
```

Replace the Ballot card block (lines ~47–56) with:

```typescript
      <div class="wrapped-admin-card">
        <h3>Ballot</h3>
        ${ballotLocked
          ? `<p>📦 Archived — ${year} Wrapped is finished. The ballot is permanently closed; results stay viewable to everyone.</p>`
          : `<p>${ballotOpen ? '🟢 Open — members can fill out.' : '🔴 Closed — members see "not open yet".'}</p>
        <form method="post" action="/admin/wrapped/ballot-open">
          <input type="hidden" name="open" value="${ballotOpen ? 'false' : 'true'}">
          <button type="submit" class="btn ${ballotOpen ? 'btn-danger' : 'btn-success'}">
            ${ballotOpen ? 'Close ballot' : 'Open ballot'}
          </button>
        </form>`}
      </div>
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS, no errors.

- [ ] **Step 3: Commit**

```bash
git add src/pages/wrapped/admin.ts
git commit -m "feat(admin): show 2026 ballot as archived when locked"
```

---

## Task 6: Era divider + next-read styles

**Files:**
- Modify: `src/styles.ts`

- [ ] **Step 1: Add styles after the `.books-list` rule**

In `src/styles.ts`, immediately after the `.books-list { … }` rule (ends ~line 768), insert:

```css
/* Era section divider in the books list — centered letterpress title */
.books-era-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.75rem;
  margin: 1.4rem 0 0.4rem;
  color: var(--primary);
}
.books-era-divider::before,
.books-era-divider::after {
  content: '';
  height: 1px;
  flex: 1;
  max-width: 80px;
  background: var(--border);
}
.books-era-divider span {
  font-family: var(--font-serif, Georgia, serif);
  font-size: 0.95rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-weight: 700;
}
.books-era-divider:first-child {
  margin-top: 0;
}

/* Upcoming "next read" row — distinguish from completed numbered cards */
.book-row--next {
  border-style: dashed;
  background: #fbf7ee;
}
.book-row-stamp-next {
  font-family: var(--font-serif, Georgia, serif);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--primary);
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}
```

Note: `--font-serif` may not be a defined CSS var; the fallback `Georgia, serif` covers that. If the codebase defines a serif var with another name, the fallback still renders correctly.

- [ ] **Step 2: Typecheck (styles is a TS string export)**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit**

```bash
git add src/styles.ts
git commit -m "style: era dividers and next-read row treatment"
```

---

## Task 7: End-to-end verification against the dev server

**Files:** none (verification only)

- [ ] **Step 1: Start the dev server (background)**

Run: `npm run dev` (runs `wrangler dev`, serves at http://localhost:8787). Wait until it reports ready.

- [ ] **Step 2: Verify the books list groups by era and counts completed only**

Run:
```bash
curl -s -c /tmp/cj -b /tmp/cj http://localhost:8787/login >/dev/null
# Log in as mack (admin) — password = username
curl -s -c /tmp/cj -b /tmp/cj -X POST http://localhost:8787/login \
  --data 'username=mack&password=mack' >/dev/null
curl -s -b /tmp/cj http://localhost:8787/books | grep -oE "books-era-divider|books read together|Way of Kings|Lightbreakers|Next"
```
Expected: three `books-era-divider` occurrences; "15 books read together"; "Way of Kings", "Lightbreakers", and "Next" present.

- [ ] **Step 3: Verify era-scoped verdicts**

Find a Pre-Erik book id (13) and a Pre-Riley book id (1):
```bash
curl -s -b /tmp/cj http://localhost:8787/books/13 | grep -c "verdict-stamp\|your-verdict-star"
```
Expected: the Way of Kings page renders. Manually confirm in a browser that book 13's verdicts list shows only haydn/mack/will (not erik/riley), and a Pre-Riley book (e.g. /books/1) shows erik/mack/haydn/will (not riley).

- [ ] **Step 4: Verify Riley can log in and has a profile**

```bash
curl -s -c /tmp/cj2 -b /tmp/cj2 -X POST http://localhost:8787/login --data 'username=riley&password=riley' -o /dev/null -w "%{http_code}\n"
curl -s -b /tmp/cj2 http://localhost:8787/profile/riley | grep -oE "Riley|Lightbreakers"
```
Expected: 302 redirect on login; profile shows "Riley" and "Lightbreakers" (his pick).

- [ ] **Step 5: Verify the admin ballot is archived and cannot reopen**

```bash
curl -s -b /tmp/cj http://localhost:8787/admin/wrapped | grep -oE "Archived|submitted|pending"
# Attempt to reopen — should be refused (no state change)
curl -s -b /tmp/cj -X POST http://localhost:8787/admin/wrapped/ballot-open --data 'open=true' -o /dev/null -w "%{http_code}\n"
curl -s -b /tmp/cj http://localhost:8787/admin/wrapped | grep -oE "Archived"
```
Expected: "Archived" present; the submission roster does NOT include Riley (4 rows max for 2026); after the reopen attempt the page still shows "Archived". Confirm `ballot_open` is still false:
```bash
npx wrangler d1 execute book-club-db --local --command "SELECT value FROM settings WHERE key='ballot_open';"
```
Expected: `false`.

- [ ] **Step 6: Verify Wrapped reveal still renders (data preserved)**

```bash
curl -s -b /tmp/cj http://localhost:8787/wrapped | grep -oE "leaderboard|Book of the Year|wrapped|Riley" | head
```
Expected: the presentation renders (reveal still unlocked). Confirm Riley does not appear as a 2026 member_pick option or voter.

- [ ] **Step 7: Stop the dev server**

Stop the background `npm run dev` process.

- [ ] **Step 8: Final typecheck + commit (if any verification fixes were needed)**

Run: `npx tsc --noEmit` → PASS. Only commit if Step 1–7 required code changes.

---

## Task 8: Apply migration to remote D1

**Files:** none (deploy step — run only after the user confirms)

- [ ] **Step 1: Apply the migration to the remote (production) D1**

> Confirm with the user before running — this mutates production data. It is additive and preserves all 2026 ballot data.

Run:
```bash
npx wrangler d1 execute book-club-db --file=./migrations/005_eras_and_riley.sql
```
Expected: success. Then verify:
```bash
npx wrangler d1 execute book-club-db --command "SELECT id,username,era_joined FROM users ORDER BY id;"
npx wrangler d1 execute book-club-db --command "SELECT COUNT(*) FROM books;"
npx wrangler d1 execute book-club-db --command "SELECT key,value FROM settings WHERE key IN ('ballot_open','ballot_locked');"
```
Expected: 5 users incl. riley; 16 books; `ballot_open=false`, `ballot_locked=true`.

- [ ] **Step 2: Deploy the worker**

Run: `npm run deploy`
Expected: successful Cloudflare Workers deploy. Spot-check the live `/books` page.

---

## Self-review notes

- **Spec coverage:** Riley (T1/T7) ✓; eras table + era_joined + era_id (T1) ✓; era-defines-readers via derived query (T2 getRatingsForBook/isUserInBookEra) ✓; 3 Pre-Erik books + Lightbreakers w/ covers (T1) ✓; era-grouped list + centered dividers + completed-only count + Next treatment (T4/T6) ✓; era-aware order number (T2) ✓; ratings UI driven by era + write guard (T2/T4) ✓; exclude Riley from 2026 Wrapped (T3) ✓; preserve data (T1 additive) ✓; perma-close + archived admin + reveal stays viewable (T1/T3/T4/T5) ✓; schema.sql/seed.sql fresh-init parity (T1) ✓; local + remote rollout (T1/T8) ✓.
- **Type consistency:** `getAllBallotMembers(db, year)` defined in T3, both call sites updated in T4. `wrappedAdminPage(…, ballotLocked)` defined in T5, call updated in T4 (T5 ordered after T4 but both committed; typecheck gate in T4 Step 5 explicitly notes the transient error resolved by T5). `isUserInBookEra` defined T2, used T4. `era_id`/`era_name`/`era_ordinal` defined on interfaces T2, used T4. `BallotMember` unchanged.
- **No placeholders:** all SQL and TS shown in full.
