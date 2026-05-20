# Book Detail Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/books/:id` in the vintage library-catalog-card aesthetic from the approved spec — a paper-styled Catalog Card hero and a Stamped Verdicts ratings block — without adding any new schema, routes, or features.

**Architecture:** All template HTML for `/books/:id` lives inline in `src/index.ts` (lines ~187–293); all CSS for the page lives in `src/styles.ts` (~lines 995–1246). The redesign is therefore confined to two files plus one small helper in `src/db.ts` for computing the "No XX" order number. Verification is manual against the running dev server — this project has no test framework.

**Tech Stack:** Cloudflare Workers, Hono, D1 (SQLite), plain HTML + CSS template strings. CSS is served from `src/styles.ts` via the `/styles.css` route.

**Spec:** `docs/superpowers/specs/2026-05-20-book-detail-redesign-design.md`

---

## File Structure

- `src/db.ts` — add `getBookOrderNumber(db, bookId)` helper.
- `src/index.ts` — rewrite the HTML body returned by the `app.get('/books/:id')` handler.
- `src/styles.ts` — add a new `/* Book detail (redesigned) */` block, remove orphaned classes from the old design.

No new files. No new routes. No new dependencies.

---

## Pre-flight checks

- [ ] **Step P1: Confirm the spec and current handler still match expectations**

Run:
```bash
grep -n "app.get('/books/:id'" /Users/mack/Developer/book-club-wrapped/src/index.ts
```

Expected: a single match around line 187. If the line number has drifted, adjust the references in later tasks accordingly — the handler body is the only place markup changes land.

- [ ] **Step P2: Start the dev server in a separate terminal**

Run (in its own terminal so it keeps running):
```bash
npm run dev
```

You'll need this server up for every "verify in browser" step below. The server hot-reloads on file save.

- [ ] **Step P3: Initialize the local DB if not already done**

If `wrangler dev` complains about missing tables, run:
```bash
npm run db:init
```

Sign in at `http://localhost:8787/login` as `mack` / `mack` and confirm you can reach `/books` and click into any book to land on the current (pre-redesign) `/books/:id` page.

---

## Task 1: Add the `getBookOrderNumber` DB helper

The hero's eyebrow needs `No 01`–`No NN`. The books list computes this from list position, but the detail page only has one book. Add a tiny helper.

**Files:**
- Modify: `src/db.ts` (append a new exported function near `getBookById`)

- [ ] **Step 1: Add the helper**

Open `src/db.ts` and locate the `getBookById` function (search `export async function getBookById`). Immediately after it, add:

```typescript
// Get the catalog order number for a book (1 = oldest, N = newest).
// Matches the `books.length - i` numbering used by the books list, since
// getBooks orders by id DESC.
export async function getBookOrderNumber(db: D1Database, bookId: number): Promise<number> {
  const row = await db.prepare(`
    SELECT COUNT(*) AS n FROM books WHERE id <= ?
  `).bind(bookId).first<{ n: number }>();
  return row?.n ?? 0;
}
```

- [ ] **Step 2: Verify the helper compiles**

Save the file and look at the dev-server terminal output. `wrangler dev` should not report any TypeScript errors. If it does, fix them before proceeding.

- [ ] **Step 3: Commit**

```bash
git add src/db.ts
git commit -m "feat(db): add getBookOrderNumber helper"
```

---

## Task 2: Add the new CSS for the redesigned page

The new design uses an entirely new set of class names. Add them additively — the old `.book-detail*` and `.book-ratings*` classes still apply to the existing markup, so the page won't break mid-redesign. Old classes will be removed in Task 4.

**Files:**
- Modify: `src/styles.ts` (append a new section at the end of the existing book-detail styles, around line 1246)

- [ ] **Step 1: Add the new styles block**

Open `src/styles.ts`. Find the closing brace of the `.ratings-locked` rule (around line 1246). On the next line, before the next existing section (`/* Profile */`), insert this block exactly as written:

```css
/* ============================================
   Book detail (redesigned) — Library Catalog Card
   ============================================ */

.book-paper {
  background: #FBF8F2;
  background-image: repeating-linear-gradient(to bottom, transparent, transparent 27px, rgba(91, 70, 54, 0.07) 28px);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 1.5rem 1.75rem;
}

.book-paper + .book-paper {
  margin-top: 1.25rem;
}

.book-eyebrow {
  font-family: 'Courier New', monospace;
  font-size: 0.7rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.book-hero {
  display: flex;
  gap: 1.6rem;
}

.book-hero-cover {
  flex-shrink: 0;
  width: 140px;
  aspect-ratio: 2 / 3;
}

.book-hero-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 3px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(0, 0, 0, 0.1);
  background: var(--bg);
}

.book-hero-cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  background: linear-gradient(135deg, var(--bg) 0%, var(--border) 100%);
  color: var(--text-muted);
  font-size: 3rem;
  font-weight: 700;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
}

.book-hero-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding-top: 0.25rem;
}

.book-hero-eyebrow {
  border-bottom: 1px solid #b3a896;
  padding-bottom: 0.45rem;
  margin-bottom: 0.7rem;
}

.book-hero-title {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.9rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--text);
}

.book-hero-author {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 1.05rem;
  color: var(--text-muted);
}

.book-picker {
  margin-top: auto;
  padding-top: 1.1rem;
  display: flex;
  align-items: center;
  gap: 0.9rem;
  text-decoration: none;
  color: inherit;
}

.book-picker-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #ffffff;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
  flex-shrink: 0;
}

.book-picker-text {
  display: flex;
  flex-direction: column;
}

.book-picker-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--primary);
  border-bottom: 1px dotted var(--primary);
  align-self: flex-start;
  margin-top: 0.15rem;
}

.book-picker:hover .book-picker-name {
  color: var(--text);
  border-bottom-color: var(--text);
}

@media (max-width: 600px) {
  .book-hero {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .book-hero-cover {
    width: 140px;
  }
  .book-hero-eyebrow {
    align-self: stretch;
  }
  .book-picker {
    margin-top: 1rem;
    justify-content: center;
  }
  .book-picker-name {
    align-self: center;
  }
}

/* Verdicts (ratings) block */

.verdicts-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.9rem;
}

.verdicts-avg {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.9rem;
  color: var(--text-muted);
}

.verdicts-avg b {
  font-size: 1.4rem;
  color: var(--text);
  font-weight: 700;
}

.verdicts-avg-empty {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.your-verdict {
  border: 2px dashed #b3a896;
  background: rgba(255, 255, 255, 0.4);
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.9rem;
  flex-wrap: wrap;
}

.your-verdict-label {
  font-family: 'Courier New', monospace;
  font-size: 0.65rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--text-muted);
  line-height: 1.3;
}

.your-verdict-stars {
  display: inline-flex;
  align-items: center;
  gap: 0.05rem;
  margin: 0;
  padding: 0;
  border: 0;
}

.your-verdict-star {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.6rem;
  line-height: 1;
  padding: 0.1rem 0.15rem;
  color: var(--border);
  transition: color 0.15s ease, transform 0.05s ease;
}

.your-verdict-star.on { color: var(--accent); }

.your-verdict-star:hover {
  color: var(--accent);
  transform: scale(1.1);
}

.your-verdict-hint {
  margin-left: auto;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.your-verdict-clear {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 0.75rem;
  text-decoration: underline;
}

.your-verdict-clear:hover { color: var(--primary); }

.verdict-stamps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
}

.verdict-stamp {
  border: 2px solid var(--primary);
  background: #ffffff;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.08);
  padding: 0.6rem 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.7rem;
}

.verdict-stamp:nth-child(4n+1) { transform: rotate(-2deg); }
.verdict-stamp:nth-child(4n+2) { transform: rotate(1.5deg); }
.verdict-stamp:nth-child(4n+3) { transform: rotate(-1deg); }
.verdict-stamp:nth-child(4n)   { transform: rotate(2deg); }

.verdict-stamp.pending {
  border-style: dashed;
  border-color: #b3a896;
  background: rgba(255, 255, 255, 0.3);
  opacity: 0.65;
}

.verdict-stamp-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.verdict-stamp.pending .verdict-stamp-avatar { opacity: 0.5; }

.verdict-stamp-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-weight: 700;
  line-height: 1;
  color: var(--text);
}

.verdict-stamp.pending .verdict-stamp-name {
  font-weight: 400;
  font-style: italic;
  color: var(--text-muted);
}

.verdict-stamp-stars {
  display: inline-flex;
  gap: 0.05rem;
  font-size: 0.9rem;
  line-height: 1;
}

.verdict-stamp-stars .star.on  { color: var(--accent); }
.verdict-stamp-stars .star.off { color: #cabba0; }

.verdict-stamp-pending-label {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.verdicts-locked {
  margin-top: 0.25rem;
  padding: 0.75rem 0.9rem;
  background: var(--bg-card-hover);
  border-radius: var(--radius-sm);
  font-size: 0.9rem;
  color: var(--text-muted);
  font-style: italic;
}
```

- [ ] **Step 2: Verify CSS loads**

The dev server should auto-reload. Open `http://localhost:8787/styles.css` in a browser tab and search for `verdict-stamp` — it should appear. If the response is a 500 or the new rules are missing, you likely have an unbalanced brace or a stray backtick (remember `styles` is a JS template literal). Fix and re-check.

The existing `/books/:id` page will still look identical — none of these classes are referenced yet.

- [ ] **Step 3: Commit**

```bash
git add src/styles.ts
git commit -m "feat(styles): add library catalog card styles for book detail"
```

---

## Task 3: Rewrite the route handler markup

This is the core change — swap the old card markup for the new paper-based layout, wire up the order number, and add the "awaiting" stamps for unrated members.

**Files:**
- Modify: `src/index.ts` (the `app.get('/books/:id', ...)` handler, currently lines ~187–293)

- [ ] **Step 1: Add `getBookOrderNumber` to the import list**

At the top of `src/index.ts`, find the import block from `./db` (currently lines 14–30). Add `getBookOrderNumber,` to the imported names — alphabetical placement after `getBookById` is fine:

```typescript
import {
  getAllMembers,
  getQuestions,
  getUserAnswers,
  saveAnswer,
  getAllAnswers,
  isWrappedVisible,
  toggleWrappedVisibility,
  getCompletionStatus,
  getBooks,
  getBookById,
  getBookOrderNumber,
  getBooksByUser,
  getUserByUsername,
  getRatingsForBook,
  setBookRating,
  clearBookRating,
} from './db';
```

- [ ] **Step 2: Replace the handler body**

Replace the entire `app.get('/books/:id', ...)` handler with the version below. The handler signature, the redirect-when-missing behavior, the rating-form POST target, and the `hasRated` gate are all preserved.

Find the existing handler (starts at `// Book detail page`, ends at `});` just before `// Set or clear current user's rating for a book`). Replace it with:

```typescript
// Book detail page
app.get('/books/:id', requireAuth(), async (c) => {
  const user = c.get('user')!;
  const isAdmin = user.username === 'mack';
  const bookId = parseInt(c.req.param('id'));
  const book = await getBookById(c.env.DB, bookId);

  if (!book) {
    return c.redirect('/books');
  }

  const orderNumber = await getBookOrderNumber(c.env.DB, bookId);
  const ratings = await getRatingsForBook(c.env.DB, bookId);
  const myRating = ratings.find(r => r.user_id === user.id)?.rating ?? 0;
  const hasRated = myRating > 0;
  const rated = ratings.filter(r => r.rating !== null);
  const avg = hasRated && rated.length
    ? (rated.reduce((s, r) => s + (r.rating as number), 0) / rated.length)
    : null;

  const stars = (filled: number) =>
    [1, 2, 3, 4, 5].map(n => `<span class="star ${n <= filled ? 'on' : 'off'}">★</span>`).join('');

  const orderLabel = `No ${String(orderNumber).padStart(2, '0')}`;
  const others = ratings.filter(r => r.user_id !== user.id);

  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${book.title} - Cliffhanger Club</title>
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
      <a href="/books" class="nav-link active">Books</a>
      <a href="/wrapped" class="nav-link">Wrapped</a>
      ${isAdmin ? '<a href="/admin" class="nav-link">Admin</a>' : ''}
      <div class="nav-user">
        <img src="${user.avatar_url}" alt="${user.display_name}" class="nav-avatar">
        <a href="/logout" class="nav-link">Logout</a>
      </div>
    </div>
  </nav>

  <div class="container">
    <a href="/books" class="back-link">← Back to Books</a>

    <section class="book-paper">
      <div class="book-hero">
        <div class="book-hero-cover">
          ${book.cover_url
            ? `<img src="${book.cover_url}" alt="Cover of ${book.title}" class="book-hero-cover-img" loading="lazy">`
            : `<div class="book-hero-cover-placeholder" aria-hidden="true">${book.title.charAt(0)}</div>`}
        </div>
        <div class="book-hero-meta">
          <div class="book-eyebrow book-hero-eyebrow">Cliffhanger Club · ${orderLabel}</div>
          <h1 class="book-hero-title">${book.title}</h1>
          <p class="book-hero-author">by ${book.author}</p>

          <a href="/profile/${book.added_by_name.toLowerCase()}" class="book-picker">
            <img src="${book.added_by_avatar}" alt="${book.added_by_name}" class="book-picker-avatar">
            <span class="book-picker-text">
              <span class="book-eyebrow">Picked by</span>
              <span class="book-picker-name">${book.added_by_name}</span>
            </span>
          </a>
        </div>
      </div>
    </section>

    <section class="book-paper">
      <div class="verdicts-header">
        <div class="book-eyebrow">— Verdicts —</div>
        ${hasRated && avg !== null
          ? `<div class="verdicts-avg"><b>${avg.toFixed(1)}</b> avg · ${rated.length} of ${ratings.length}</div>`
          : `<div class="verdicts-avg-empty">Rate to see others</div>`}
      </div>

      <form action="/books/${book.id}/rating" method="post" class="your-verdict">
        <div class="your-verdict-label">Your<br>verdict</div>
        <div class="your-verdict-stars">
          ${[1, 2, 3, 4, 5].map(n => `
            <button type="submit" name="rating" value="${n}" class="your-verdict-star ${n <= myRating ? 'on' : 'off'}" aria-label="Rate ${n} star${n === 1 ? '' : 's'}">★</button>
          `).join('')}
        </div>
        <div class="your-verdict-hint">
          ${hasRated
            ? `tap a star to change · <button type="submit" name="rating" value="0" class="your-verdict-clear" aria-label="Clear rating">clear</button>`
            : `tap a star to rate`}
        </div>
      </form>

      ${hasRated ? `
        <div class="verdict-stamps">
          ${others.map(r => r.rating !== null ? `
            <div class="verdict-stamp">
              <img src="${r.avatar_url}" alt="${r.display_name}" class="verdict-stamp-avatar">
              <div>
                <div class="verdict-stamp-name">${r.display_name}</div>
                <div class="verdict-stamp-stars">${stars(r.rating)}</div>
              </div>
            </div>
          ` : `
            <div class="verdict-stamp pending">
              <img src="${r.avatar_url}" alt="${r.display_name}" class="verdict-stamp-avatar">
              <div>
                <div class="verdict-stamp-name">${r.display_name}</div>
                <div class="verdict-stamp-pending-label">— awaiting —</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<p class="verdicts-locked">Pick your rating to reveal what everyone else thought.</p>`}
    </section>
  </div>
</body>
</html>`);
});
```

- [ ] **Step 3: Reload the page**

In the browser, hard-reload `http://localhost:8787/books/<some-id>` (e.g. `/books/4` for Solaris). The dev server hot-reloads on save.

Confirm at first glance:
- The page is now made of two cream paper panels with subtle horizontal ruling lines.
- The cover sits on the left, smaller and with a strong shadow.
- A monospace eyebrow `CLIFFHANGER CLUB · No XX` sits above the title with a thin underline rule.
- The picker has a big circular avatar (64px) anchored to the bottom of the metadata column, with a small uppercase "PICKED BY" label and the picker's name below it (Georgia serif, dotted underline).

If nothing renders or the page is unstyled, check the dev-server terminal for a TypeScript error from Task 1's import line.

- [ ] **Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat(books): redesign book detail page with catalog card layout"
```

---

## Task 4: Verify the four ratings states

Walk through every branch of the new ratings UI so nothing is broken.

- [ ] **Step 1: State A — current user has not rated yet**

If you've already rated as `mack`, clear the rating first by clicking the `clear` button on a book detail page where it's visible. Then reload.

Confirm:
- Header reads `Rate to see others` on the right.
- "Your verdict" dashed box is visible, all five stars are dim (`--border` color).
- Hint text reads `tap a star to rate` (no `clear` button shown).
- Member stamps section is **hidden**, replaced by the muted `verdicts-locked` message `Pick your rating to reveal what everyone else thought.`

- [ ] **Step 2: State B — current user just rated, no other ratings exist**

Pick a book that no other seeded users have rated. Click a star to set your rating to 4.

Confirm:
- Page reloads (POST → redirect).
- Header now reads `4.0 avg · 1 of <N>` (where N is total member count).
- "Your verdict" dashed box shows 4 stars filled in gold.
- Hint text reads `tap a star to change · clear`.
- Below the box: stamps for every **other** member, all in the dashed `pending` style with `— awaiting —` in italic. Each stamp is slightly rotated (alternating).

- [ ] **Step 3: State C — mixed ratings**

In your local DB shell, set a couple of other members' ratings on the same book:

```bash
wrangler d1 execute book-club-db --local --command "INSERT OR REPLACE INTO book_ratings (book_id, user_id, rating) VALUES (4, 1, 5), (4, 2, 3);"
```

(Replace `4` with the book id you're testing on; user ids 1 and 2 just need to exist and not be you.)

Reload the detail page.

Confirm:
- Header average updates (e.g. `4.0 avg · 3 of 4`).
- The two stamps for users 1 and 2 are now solid-bordered with their stars filled in correctly.
- Any remaining member is still a dashed `— awaiting —` stamp.
- Stamps rotate in the deterministic pattern `-2°, 1.5°, -1°, 2°` based on DOM order.

- [ ] **Step 4: State D — mobile width**

Open browser devtools, set viewport to 375px (iPhone SE).

Confirm:
- The hero collapses to a single column: cover on top, eyebrow + title + author + picker all centered below.
- The "Picked by" label and name are centered (no left-aligned dotted underline floating to the wrong side).
- The verdicts header still reads on one line; the "Your verdict" dashed box may wrap (the hint text drops to a new line) — this is acceptable.
- Member stamps wrap to multiple rows.
- No horizontal scroll.

- [ ] **Step 5: State E — book with no cover image**

In the DB shell:

```bash
wrangler d1 execute book-club-db --local --command "UPDATE books SET cover_url = NULL WHERE id = 4;"
```

Reload `/books/4`.

Confirm:
- The placeholder block renders in the cover slot: a gradient square with the first letter of the title centered.
- Restore the cover when done:

```bash
wrangler d1 execute book-club-db --local --file=./migrations/0001_book_covers.sql
```

---

## Task 5: Remove the now-orphaned CSS

With the new page in place, the old `.book-detail*` and `.book-ratings*` classes are no longer referenced anywhere except `/profile/:username` (which uses unrelated `.book-card`, `.book-info`, `.book-title`, `.book-author`). The shared `.star`, `.star.on`, `.star.off` classes are still used by other pages — **leave them**.

**Files:**
- Modify: `src/styles.ts` (delete the old `/* Book Detail */` and `/* Book ratings */` sections)

- [ ] **Step 1: Grep for any remaining references**

Run:

```bash
grep -nE "(\.book-detail|\.book-ratings|\.ratings-header|\.ratings-avg|\.my-rating|\.star-btn|\.star-clear|\.ratings-list|\.rating-row|\.rating-who|\.rating-avatar|\.rating-stars|\.rating-empty|\.ratings-locked)" /Users/mack/Developer/book-club-wrapped/src/
```

Expected: **matches only in `src/styles.ts`** (the CSS itself). If there's a match in `src/index.ts` or elsewhere, stop — something in Task 3 wasn't fully replaced. Investigate before deleting CSS.

- [ ] **Step 2: Delete the old rules**

In `src/styles.ts`, delete every rule whose selector is one of:

- `.book-detail`
- `.book-detail-cover`
- `.book-detail-cover-img`
- `.book-detail-cover-placeholder`
- `.book-detail-meta`
- `.book-detail-title`
- `.book-detail-author`
- `.book-detail-picker`
- `.book-detail-avatar`
- `a.book-detail-picker`
- `a.book-detail-picker:hover`
- The `@media (max-width: 600px)` block that contains `.book-detail`, `.book-detail-cover`, and `.book-detail-picker` (delete the whole media block — its only rules are these three)
- `.book-ratings`
- `.ratings-header`
- `.ratings-header h2`
- `.ratings-avg`
- `.my-rating`
- `.my-rating-label`
- `.star-buttons`
- `.star-btn`
- `.star-btn.on`
- `.star-btn:hover`
- `.star-clear`
- `.star-clear:hover`
- `.ratings-list`
- `.rating-row`
- `.rating-who`
- `.rating-who:hover`
- `.rating-avatar`
- `.rating-stars`
- `.rating-empty`
- `.ratings-locked`

**Keep**:
- `/* Book Detail */` section header line + the `.back-link` and `.back-link:hover` rules (still used by Task 3's `<a class="back-link">`).
- The `.star`, `.star.on`, `.star.off` rules — these are referenced by other pages (wrapped, etc.).

After deletion, the section between `.back-link:hover { color: var(--primary); }` and `/* Profile */` should contain only the new `/* Book detail (redesigned) — Library Catalog Card */` block added in Task 2, plus those shared `.star` rules.

- [ ] **Step 3: Verify the page still renders correctly**

Hard-reload `/books/4` in the browser. Page should look identical to Task 4's verified state. No styling regressions.

If anything looks wrong, you deleted too much — the most common culprits are accidentally removing `.star`/`.star.on`/`.star.off` or removing `.back-link`. Restore from git if needed:

```bash
git checkout src/styles.ts
```

(That undoes only Task 5; Task 2's additions are in the previous commit.)

- [ ] **Step 4: Commit**

```bash
git add src/styles.ts
git commit -m "refactor(styles): remove orphaned book-detail and ratings classes"
```

---

## Self-review against the spec

Spec section → implementing task:

| Spec section | Where it lands |
|---|---|
| Catalog Card hero — cover left, ruled metadata right | Task 2 (`.book-hero*`, `.book-paper`), Task 3 (markup) |
| Eyebrow `CLIFFHANGER CLUB · No XX` with thin rule | Task 1 (helper), Task 2 (`.book-hero-eyebrow`), Task 3 (markup) |
| Title in Georgia serif 1.9rem, author italic | Task 2 (`.book-hero-title`, `.book-hero-author`) |
| Picker block: 64px avatar, label + name, anchored to bottom | Task 2 (`.book-picker*`, `margin-top: auto`), Task 3 (markup) |
| Mobile ≤600px collapses hero to centered column | Task 2 (media query) |
| Stamped Verdicts container always renders | Task 3 (second `<section class="book-paper">`) |
| Header: eyebrow + avg/count or "Rate to see others" | Task 3 (`verdicts-header` conditional), Task 4 (verified) |
| Your verdict dashed box with stars + hint + clear | Task 2 (`.your-verdict*`), Task 3 (form markup), Task 4 (verified) |
| Member stamps with deterministic rotation | Task 2 (`nth-child` rotations), Task 3 (markup), Task 4 (verified) |
| "Awaiting" pending stamps for null-rating members | Task 2 (`.verdict-stamp.pending`), Task 3 (conditional), Task 4 step 2 (verified) |
| Locked message when not hasRated | Task 2 (`.verdicts-locked`), Task 3 (conditional), Task 4 step 1 (verified) |
| Form posts to `POST /books/:id/rating` unchanged | Task 3 (form `action` preserved) |
| No new schema | Confirmed — no migrations in this plan |
| Out-of-scope items (picker note, stats, takes, timeline) | Not present in any task — correctly excluded |

No spec requirement is unhandled. No placeholders. No undefined references — `getBookOrderNumber` is defined in Task 1 before being imported in Task 3; every CSS class used in Task 3 is defined in Task 2.

---

## Done criteria

- Three commits on `main` (db helper, new styles, handler rewrite) plus a fourth for the orphaned-CSS cleanup.
- `/books/:id` matches the approved spec at desktop and 375px widths.
- All five ratings states (not rated / rated alone / mixed / mobile / no cover) verified manually.
- `npm run dev` reports no TypeScript errors.
- No references to old `.book-detail*` or `.book-ratings*` classes remain in `src/`.
