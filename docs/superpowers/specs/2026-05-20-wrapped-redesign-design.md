# Cliffhanger Club Wrapped — Redesign

## Summary

A year-end book club ballot and reveal experience. Each member fills out a mobile-first ballot of superlative questions plus a star-rating for every book read that year. After everyone submits and the admin unlocks the reveal, a desktop presentation mode plays a Spotify-Wrapped-style slide deck — one click per slide, parchment aesthetic, every reveal showing all four members' picks side-by-side with the winning books highlighted in gold.

The existing single-page Wrapped (general questions, aggregated text answers) is replaced entirely.

## Goals

- Replace the current generic "year-in-review questionnaire" with a structured, presentation-worthy ballot.
- Make the ballot fast and pleasant to complete on a phone (one question per screen, big tap targets, auto-save).
- Make the reveal a cinematic group experience the admin runs from a laptop at the meetup.
- Treat the small membership (4) as a feature: every reveal shows everyone's vote, so the spread and disagreement are visible without separate "vote breakdown" slides.

## Non-goals

- Per-member personal recap experience. The reveal is group-only; if a member wants their own picks, they look at their submitted ballot, not a separate "your Wrapped".
- Live multi-device sync during the reveal. Presenter clicks through on one desktop; everyone watches that screen.
- Auto-advancing playback or background music.
- Cross-year statistics. Each year is its own scoped experience.

## User flow

**Ballot phase**
1. Admin opens the ballot for a given year by setting `ballot_open=true` and `wrapped_year=YYYY`.
2. Each member visits `/wrapped/ballot` on their phone.
3. They step through 13 superlative questions one at a time (Next / Back, progress bar).
4. They land on the final rating screen and rate all 10 books 1–5 stars.
5. They submit. Their answers are locked (no edits after submit — keeps the reveal honest).
6. Admin sees a status grid of who has submitted in the admin page.

**Reveal phase**
1. Once all four members have submitted, admin flips `reveal_unlocked=true`.
2. Anyone visiting `/wrapped` on desktop sees the presentation.
3. Mobile visitors see a "this is designed for the group reveal — open on a laptop for the full effect" message with a "view anyway" link that falls through to the desktop layout. Not blocked, just discouraged.
4. Presenter clicks (or hits Space / →) to advance through ~20 slides.
5. ← goes back; ESC exits to a closing card.

## The ballot

14 screens total (13 question screens + 1 ratings screen), mobile-first single-column layout, parchment aesthetic. Progress bar is fine-grained: each question = 1 step (steps 1–13), each book rated on the ratings screen = 1 step (steps 14–23), for 23 progress increments total. The progress bar advances as the user taps stars on the ratings screen even though they stay on the same screen.

### Question types

| Type | Count | Answer shape | UI |
|------|-------|--------------|----|
| `book_pick` | 9 | one book ID from the year's completed books | scrollable list of all eligible books, each row = mini-cover + title + author, tap to select |
| `member_pick` | 2 | one user ID | list of 4 members with avatars |
| `short_text` | 2 | free text, single line | text input with placeholder hint |

### Ratings section

After question 13, a single "Rate this year's reads" screen lists all 10 completed books with a 5-star row each. Stars are 32px for thumb-friendly tapping. Submitting the ballot requires all 10 ratings to be set.

### Question list (initial seed for 2024)

Pick-a-book (9):
1. 📖 Favorite book of the year
2. 💬 Best discussion
3. 🪨 Hardest read
4. 😲 Most surprising
5. ♻️ Most likely to reread
6. 😂 Funniest
7. 🎬 Best ending
8. 🧑 Best protagonist
9. 😈 Best villain or antagonist

Pick-a-member (2):
10. 🏆 Best book pick of the year
11. 🔥 Hottest take of the year

Short-text (2):
12. ✍️ Best line or quote you read this year
13. 📝 Word of the year

The question set is editable via admin (so 2025 can swap questions). Order matters — it's the order shown to members AND the default order in the reveal deck.

### Ballot UX details

- One question per screen.
- Progress bar at top shows step N of 23.
- Each Next persists the answer immediately (auto-save).
- A member can leave and return — `/wrapped/ballot` resumes at their last unanswered question.
- The Back button returns to a previous question and shows the saved answer.
- Submit button is only enabled on the final screen when all 10 ratings are set.
- After submit, `/wrapped/ballot` shows "✓ ballot submitted — waiting for the rest of the club".

## The reveal

Desktop-only. Full-viewport canvas, parchment radial-gradient background, gold accent ornaments.

### Slide deck (20 slides)

| # | Type | Content |
|---|------|---------|
| 1 | Intro | "❦ Cliffhanger Club / 2024 / Year in Review" |
| 2 | Stat | Big number: total books read that year |
| 3 | Stat | Big number: year range of the books (oldest → newest publication year) |
| 4 | Stat | Big number: count of distinct authors |
| 5–13 | Book-pick reveal | One per pick-a-book question, in ballot order |
| 14 | Quote card | Word of the Year — all four members' words shown big |
| 15 | Quote card | Best Lines — all four sentences in italic |
| 16 | Member-pick reveal | Hottest Take |
| 17 | Member-pick reveal | Best Book Pick |
| 18 | Leaderboard | All 10 books ranked by average rating |
| 19 | Finale | Book of the Year — highest average rating, each member's rating shown |
| 20 | Outro | "See you in 2025 — Cliffhanger Club" |

If a future year has more/fewer books or different short-text questions, slide counts adjust accordingly.

### Reveal slide layout (Layout C)

For each `book_pick` question:
- Top: "Question N of M · pick a book" label, then the question title in italic serif.
- Body: 4-column grid, one card per member. Each card shows:
  - Avatar with member's initial (40–56px circle)
  - Member name in small caps
  - Mini book cover (2:3 aspect ratio) showing their pick
  - Book title beneath
- Winning cards (members who picked the consensus book) have:
  - Avatar background swapped to gold (`#c9a227`)
  - Slight scale-up (`transform: scale(1.1)`)
  - Cover gains a gold outline and lifted shadow
- Bottom: italic caption like "— Solaris takes it, three to one —" or "— a tie —"

For `member_pick` questions:
- Same 4-column layout, but each card shows the voter's avatar + name on top, then the member they pointed at (large avatar + name) inside a sub-card. Winning voters (those who pointed at the consensus pick) get gold highlight.

### Reveal animation

On click/key-advance, the new slide appears with a subtle stagger — cards fade in from `opacity:0` and `translateY(8px)` over ~600ms, gold-highlight state present from the start. No multi-stage suspense; one click = full slide.

### Tie handling

If two or more books tie for the most votes on a `book_pick` reveal, all cards picking any of the tied books are highlighted. Caption reads "— a tie between Solaris and Lamb —". Same rule for `member_pick`.

### Book of the Year

Computed at reveal-render time as `AVG(rating)` per book across all four members, ordered descending. Ties broken by total number of 5-star ratings; if still tied, alphabetical by title (rare enough that we don't need fanfare). The finale slide shows the winning book's cover large, the average rating in big type, and each member's stars beneath.

### Stat values

Computed from the books DB at reveal-render time, scoped to `wrapped_year`:
- Total books: count of completed books with `read_date` in the year.
- Year range: min/max of book publication years (requires adding `year_published` to `books`, see schema changes).
- Distinct authors: count of distinct `author` strings among the year's books.

## Data model

### Schema changes

**Drop:** `questions`, `answers` (current generic Q&A is replaced).

**New tables:**

```sql
CREATE TABLE ballot_questions (
  id INTEGER PRIMARY KEY,
  year INTEGER NOT NULL,
  position INTEGER NOT NULL,            -- ordering in ballot and deck
  question_type TEXT NOT NULL,          -- 'book_pick' | 'member_pick' | 'short_text'
  emoji TEXT,
  title TEXT NOT NULL,
  hint TEXT,                            -- shown beneath the title on mobile
  UNIQUE(year, position)
);

CREATE TABLE ballot_answers (
  id INTEGER PRIMARY KEY,
  question_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  book_id INTEGER,                      -- set when type = book_pick
  target_user_id INTEGER,               -- set when type = member_pick
  text_value TEXT,                      -- set when type = short_text
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(question_id, user_id),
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
```

`book_ratings` already exists in the current schema — reuse as-is. (It's per-user-per-book 1–5; the ballot's rating screen writes here.)

**Books table addition:** add `year_published INTEGER` to enable the year-range stat.

**Settings keys:**
- `wrapped_year` — integer string, e.g. `"2024"`.
- `ballot_open` — `"true"` | `"false"`.
- `reveal_unlocked` — `"true"` | `"false"`.

### Eligible books for a given year

A book is in the year's pool when `status = 'completed'` AND `read_date` falls in `wrapped_year`. The book-pick question lists are filtered to this set. The rating screen iterates this set.

**Migration note:** the current `books` rows in `seed.sql` have `status='completed'` but no `read_date`. Implementation must backfill `read_date` on the existing 10 books (assigning them all to 2024, the current target year) AND set `year_published` for each so the year-range stat renders. Without this, the eligible-books query returns zero rows and the ballot is empty.

### Validation rules

- A `book_pick` answer's `book_id` must reference a book in the year's pool.
- A `member_pick` answer's `target_user_id` must be a different user from `user_id` (no voting for yourself).
- A `short_text` answer max 280 chars (sentence-or-less budget).
- Ballot submission requires: an answer for every `ballot_questions` row in that year, and a `book_ratings` row for every book in the year's pool. Server enforces this — the client also checks but server is the gate.
- Once a `ballot_submissions` row exists for `(user_id, year)`, no further writes to that user's `ballot_answers` or `book_ratings` for that year are allowed.

## Routes

| Route | Method | Behavior |
|-------|--------|----------|
| `/wrapped` | GET | If reveal locked → "coming soon" page. If unlocked + mobile → "view on desktop" hint. Else → presentation. |
| `/wrapped/ballot` | GET | If `ballot_open=false` → "ballot closed" page. Else → mobile ballot, resumed at last unanswered question. |
| `/wrapped/ballot/answer` | POST | Persist a single answer (auto-save on Next). |
| `/wrapped/ballot/rating` | POST | Persist a single book rating. |
| `/wrapped/ballot/submit` | POST | Validate completeness, write `ballot_submissions` row. |
| `/admin/wrapped` | GET | Admin panel: see who's submitted, edit questions for current year, toggle `ballot_open`/`reveal_unlocked`, set `wrapped_year`. |

## Permissions

- Members: can fill and submit their own ballot when `ballot_open=true`. Can view reveal when `reveal_unlocked=true`.
- Admin (hardcoded `mack`, matching current pattern): all member capabilities plus admin panel access and write to `settings`/`ballot_questions`.

## Aesthetic details

Extends the existing brand tokens from `src/styles.ts`:
- `--bg-dark: #F6F5F1` (parchment cream)
- `--primary: #5b4636` (ink brown)
- `--accent: #c9a227` (gold)
- Serif: Georgia (already used)

Reveal-specific additions:
- Slide canvas: radial gradient from `#f9f6ef` (top) to `#ebe3d2` (bottom).
- Gold ornament border inset 10–14px on every slide.
- Winning highlight: gold avatar, gold cover outline, soft gold shadow.
- Finale slide background: radial gradient from `#c9a227` to `#8a6b15` (gold-on-gold for the "wow" moment).
- Card lift/glow on winners uses `transform: scale(1.1)` and `box-shadow: 0 0 0 2px #c9a227, 4px 6px 8px rgba(201,162,39,.3)`.

## Open / resolved decisions

| Decision | Resolution |
|---|---|
| Per-book vs ballot-style questions | Ballot-style: members answer once at year-end, picking from a fixed dropdown of books |
| Personal vs group reveal | Group reveal, presenter mode on desktop |
| Slide deck depth | Full theatrical: stats + reveals + quote cards + leaderboard + finale (~20 slides) |
| Reveal layout | Layout C: all four member cards in a row, winner highlighted |
| Aesthetic | Parchment on-brand (cream + ink + gold, serif) |
| Reveal pacing | All-at-once per slide; one click advances |
| Member spotlight slides | Cut — every reveal already shows every member's pick |
| Most-contested / closest-finish interstitials | Cut — same reason |
| Ratings | Added to ballot (1–5 per book), drive the Book of the Year |
| Old wrapped data | Trash — drop existing `questions`/`answers`, drop the current `/wrapped` page implementation |
| Ballot open/close | Admin gates with `ballot_open` setting |
| Tie handling | All tied winners highlighted, caption notes the tie |
| Voting for yourself in member-pick | Disallowed at validation level |

## Risks / things to watch

- **All four members must submit** before reveal is meaningful. Admin panel shows submission status so it's obvious who's holding up the show.
- **Book covers**: many slides depend on book cover art. If `cover_url` is null, fall back to a generated cover with title/author on the gold-on-ink gradient (already used in mockups).
- **Year transition**: when admin sets `wrapped_year=2025`, existing 2024 ballot_answers/submissions should remain queryable but new ballot UI shows the 2025 ballot. Schema's `year` column on `ballot_questions` and `ballot_submissions` enables this; `ballot_answers` inherits year via its question.
- **Question editing**: if admin edits a question after answers exist, the existing answers may no longer make sense. Admin panel should warn and ideally prevent edits to questions with answers; edits should require either deleting answers or only changing cosmetic fields (emoji, hint).

## Out of scope (future)

- Per-member personal Wrapped pages.
- Mobile reveal mode.
- Cross-year stats / Hall of Fame.
- Sharing slides as images.
- Comments or chat during the reveal.
- Editing a submitted ballot.
