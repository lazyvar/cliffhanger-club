# Design: Members, Eras & Reader Eligibility

**Date:** 2026-05-30
**Status:** Approved (design) — pending spec review

## Goal

Add Riley as a club member, introduce an "era" concept that records which
members read which books, add three older "Pre-Erik Era" books and Riley's
upcoming pick, and group the book list by era with centered divider titles.
Riley joined after the 2026 reading year, so he must be excluded from the
(already-finished) 2026 Wrapped without disturbing its data.

## Decisions (from brainstorming)

1. **Era defines readers.** A book belongs to one era; the era determines who
   read it. No per-book reader exceptions (YAGNI).
2. **Newest era is named "Current Era."**
3. **Eras drive the ratings UI** — only an era's members appear as raters on its
   books.
4. **Riley is excluded from 2026 Wrapped**, the 2026 data is preserved, and the
   2026 ballot is permanently closed.

## Era model

Readership here is purely **cumulative by join order**: a member who joins later
never read earlier books, and there are no exceptions. That collapses to a join
ordinal rather than a per-book reader table.

### Schema changes

- **New `eras` table:**

  ```sql
  CREATE TABLE eras (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    ordinal INTEGER NOT NULL UNIQUE  -- 1 = oldest era
  );
  ```

  Seed:

  | id | name           | ordinal |
  |----|----------------|---------|
  | 1  | Pre-Erik Era   | 1       |
  | 2  | Pre-Riley Era  | 2       |
  | 3  | Current Era    | 3       |

- **`users.era_joined INTEGER`** — the era ordinal at which the member joined:

  | user  | era_joined |
  |-------|------------|
  | mack  | 1          |
  | haydn | 1          |
  | will  | 1          |
  | erik  | 2          |
  | riley | 3          |

- **`books.era_id INTEGER REFERENCES eras(id)`** — the era a book belongs to.

### Derived readership

Readers of a book = users where `era_joined <= (book's era ordinal)`.

- Pre-Erik Era (ordinal 1) → haydn, mack, will
- Pre-Riley Era (ordinal 2) → + erik
- Current Era (ordinal 3) → + riley

This reproduces exactly the approved member sets with one fewer table and
nothing to keep in sync.

## New member: Riley

Insert into `users`: `username='riley'`, `display_name='Riley'`,
`avatar_url='/images/riley.png'` (asset already exists), `id=5`, `era_joined=3`,
`password_hash` = SHA-256 of `riley:riley`
(`40733e204dada308aaee92b09216251e526e217330682849d3a2c49ed344d4d1`), matching
the existing "password = username" convention. He appears on the login screen
and gets a profile page automatically.

## New books (4)

Existing books keep ids 1–12. New books take the next ids; era ordinal (not id)
controls list placement, so the Pre-Erik books sort to the bottom without
renumbering anything.

| id | Title                  | Author            | Picked by | era_id | status    | read_date |
|----|------------------------|-------------------|-----------|--------|-----------|-----------|
| 13 | The Way of Kings       | Brandon Sanderson | haydn (3) | 1      | completed | NULL      |
| 14 | Glorious Exploits      | Ferdia Lennon     | mack (2)  | 1      | completed | NULL      |
| 15 | Fahrenheit 451         | Ray Bradbury      | will (4)  | 1      | completed | NULL      |
| 16 | Lightbreakers: A Novel | Aja Gabel         | riley (5) | 3      | upcoming  | NULL      |

The Pre-Erik books are listed in the order the user gave them, which is treated
as chronological (id asc = oldest first), so The Way of Kings is the club's
No 01. Their `read_date` is left NULL so they do not enter the 2026 Wrapped
(eligibility requires `read_date LIKE '2026-%'`). Lightbreakers is `upcoming`
(the next read) and likewise excluded from Wrapped.

The 12 existing books are backfilled to `era_id = 2` (Pre-Riley Era).

`cover_url` for the new books (covers downloaded into `public/images/covers/`,
~2:3 JPEGs like the existing ones — Open Library for the first three, the
user-supplied Amazon image for Lightbreakers):

| id | cover_url |
|----|-----------|
| 13 | `/images/covers/the-way-of-kings.jpg` |
| 14 | `/images/covers/glorious-exploits.jpg` |
| 15 | `/images/covers/fahrenheit-451.jpg` |
| 16 | `/images/covers/lightbreakers.jpg` |

## Book list display (`/books`)

- **Ordering:** `ORDER BY e.ordinal DESC, b.id DESC` — newest era first, newest
  book first within an era.
- **Era dividers:** render the books in three groups, each preceded by a
  centered divider showing the era name: *Current Era* → *Pre-Riley Era* →
  *Pre-Erik Era*. New `.books-era-divider` element + CSS in `styles.ts`.
- **"No." stamps:** stay globally chronological across completed books
  (oldest completed = No 01 … newest = No 15). The upcoming Lightbreakers shows
  under Current Era with no number and a "Next read" treatment instead of a
  stamp.
- **Header count:** "N books read together" counts completed books only (15),
  excluding the upcoming pick.

## Ratings UI (`/books/:id`)

- `getRatingsForBook` changes to return only the book's era members
  (`era_joined <= era ordinal`) instead of all users. Riley no longer appears on
  Pre-Riley/Pre-Erik books; erik and riley no longer appear on Pre-Erik books.
  Average and "X of Y" counts already derive from this set, so they stay honest.
- `getBookOrderNumber` becomes era-aware: a book's number = count of completed
  books at or before it in `(era ordinal, id)` order. Upcoming books return no
  number.
- The `POST /books/:id/rating` route gains a guard: reject (no-op + redirect) a
  rating from a user who is not a member of the book's era, so a non-reader
  cannot dirty the data.

## Wrapped 2026

The 2026 Wrapped is finished. Its data (`ballot_answers`, `ballot_submissions`,
`book_ratings`) must be preserved; `reveal_unlocked` stays true so results remain
viewable.

- **Exclude Riley.** Scope the wrapped member roster and submission status to
  members who had joined by the wrapped year:

  ```sql
  WHERE era_joined <= (
    SELECT COALESCE(MAX(e.ordinal), 999)
    FROM books b JOIN eras e ON e.id = b.era_id
    WHERE b.status = 'completed' AND b.read_date LIKE ? || '-%'
  )
  ```

  Applied to `getAllBallotMembers` and `getAllSubmissionStatus`. For 2026 the
  cap is 2 (all 2026 books are Pre-Riley Era), so Riley (era_joined 3) is
  excluded from member_pick options, the presentation roster, and admin
  submission tracking. A future year with Current-Era books would raise the cap
  and include him automatically — no hardcoding.
- **Perma-close the ballot.** New setting `ballot_locked='true'`. The
  `POST /admin/wrapped/ballot-open` route refuses to open while locked, and the
  admin page shows the ballot as archived/permanently closed instead of an
  open/close toggle. `ballot_open` is set to `false`. The reveal toggle is
  unaffected.

## Rollout

- New migration `migrations/005_eras_and_riley.sql`:
  - create `eras`, seed 3 rows
  - `ALTER TABLE users ADD COLUMN era_joined INTEGER`
  - `ALTER TABLE books ADD COLUMN era_id INTEGER REFERENCES eras(id)`
  - set `users.era_joined` for the 4 existing users
  - backfill existing books to `era_id = 2`
  - insert Riley
  - insert the 4 new books
  - insert/update settings: `ballot_open='false'`, `ballot_locked='true'`
  - **does not** delete any ballot/rating data
- Apply to **local and remote** D1 (`wrangler d1 execute book-club-db [--local] --file=...`).
- Update `schema.sql` (new tables/columns + `ballot_locked` seed) and `seed.sql`
  (Riley, era_joined values, books with era_id, new books) so a fresh
  `npm run db:init` reproduces this state.

## Code changes summary

- `src/db.ts`: extend `Book`/`BookWithUser` with era fields; update `getBooks`,
  `getBookById`, `getBookOrderNumber`, `getRatingsForBook`; (optionally
  `getBooksByUser` ordering).
- `src/db-wrapped.ts`: era-scope `getAllBallotMembers` and
  `getAllSubmissionStatus`; add `isBallotLocked` helper; guard `setBallotOpen`
  caller via the route.
- `src/index.ts`: group `/books` by era with dividers + completed-only count;
  era-aware order number on book detail; era guard on the rating POST; lock
  guard on `ballot-open`; archived state on the admin page.
- `src/styles.ts`: `.books-era-divider` (centered title) and "next read"
  treatment.
- `src/pages/*`: admin page archived/locked state; ballot pages already gated by
  `ballot_open`.

## Out of scope (YAGNI)

- No admin UI for creating eras or members (seed/migration only).
- No per-book reader exceptions.
- No changes to the ratings leaderboard math (it already counts only members who
  actually rated).
