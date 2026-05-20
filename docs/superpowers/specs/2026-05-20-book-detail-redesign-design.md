# Book Detail Page Redesign

**Status:** Approved — ready for implementation plan
**Date:** 2026-05-20
**Scope:** Visual redesign of `/books/:id` (the book detail page). No new schema, no new features.

## Goal

Replace the current plain card layout with a vintage **library catalog card** aesthetic that carries forward the "No XX" stamp motif already used on the books list. The page is now built from two papered-and-ruled sections: a **Catalog Card hero** and a **Stamped Verdicts ratings block**.

## What we keep

All current functionality is preserved:

- Cover image + title + author
- Picker name → links to `/profile/<username>`
- Star-button form posting to `POST /books/:id/rating` (1–5 to set, 0 to clear)
- Ratings locked until current user has rated (`hasRated` gate)
- Average + count, computed only from `rated.length` (members with non-null rating)
- Back-link to `/books`

No new database columns. No new routes. No new POST endpoints.

## Sections

### 1. Catalog Card hero

The hero is a "paper" container (cream `#FBF8F2` background with subtle horizontal ruling lines) and contains a two-column layout:

**Left column (flex-shrink 0):**
- Cover image, 140px wide × 210px tall (`aspect-ratio: 2 / 3`), with strong drop shadow `0 10px 28px rgba(0,0,0,0.4)`, very small border-radius (~3px) so it looks like a real book.
- Placeholder treatment unchanged (gradient + first letter).

**Right column (flex 1):**
- Top: a thin ruled line below a monospace eyebrow reading `CLIFFHANGER CLUB · No XX` (uppercase, 0.2em letter-spacing, 0.65rem, `--text-muted`). The "No XX" number is the same `books.length - i` calculation already used in the books list — see "Order number" below.
- Title in Georgia serif, 1.9rem, bold.
- Author below the title in Georgia serif italic, `--text-muted`.
- A spacer pushes the **picker block** to the bottom of the column (`margin-top: auto`).
- Picker block: 64px circular avatar with a 2px white ring and soft shadow, beside a two-line stack: monospace eyebrow `PICKED BY` over the picker's display name in Georgia serif 1.1rem bold, wrapped in an `<a href="/profile/<username>">` with a dotted underline.

On viewports `≤ 600px` the hero collapses to a centered single column (cover on top, metadata below) — same breakpoint behavior as today.

### 2. Stamped Verdicts ratings

A second "paper" container below the hero. The whole container always renders; what's inside it depends on whether the current user has rated (matches today's gate).

**Header row** (always shown):
- Left: monospace `— VERDICTS —` eyebrow.
- Right: Georgia serif `4.2 avg · 5 of 6` (number bigger than the label) when `hasRated && rated.length > 0`; otherwise the muted text `Rate to see others`.

**Your verdict** (always shown — this is the rating control):
- Dashed border box (`2px dashed --border`), translucent white background.
- Left: monospace two-line label `YOUR / VERDICT`.
- Middle: the existing five star-button `<form>` posting to `POST /books/:id/rating`, visually larger (1.6rem font) and inline.
- Right: when the user has rated, small hint text `tap a star to change` and the existing `clear` button (posts `rating=0`). When not yet rated, hint reads `tap a star to rate`.

**Member stamps** (only shown when `hasRated`):
- Flex-wrap row of stamp cards, one per other member (not the current user).
- Members with a non-null `rating`: 2px solid `--primary` border, white background, soft shadow, `padding: 0.6rem 0.9rem`, slight rotation (alternating `-2deg / 1.5deg / -1deg / 2deg` based on index modulo 4 — deterministic, so it doesn't reshuffle on rerender). Inside: 28px circular avatar + a two-line stack of name (Georgia serif bold) and stars (gold filled / muted off).
- Members with `rating === null`: faded dashed-border stamp with the label `— awaiting —` in italic Georgia, same rotation rule. (This is **new** — today we filter them out entirely.)

**Locked message** (only shown when `!hasRated`):
- Below the "Your verdict" box, render the existing `Pick your rating to reveal what everyone else thought.` message in the muted/italic style used today.

## Order number

The books list computes `No XX` inline from list position. The detail page needs the same number for the eyebrow. Two options, both fine — pick whichever feels cleaner during implementation:

- **A.** Have the route fetch the full books list and find the position of the current book.
- **B.** Add a `getBookOrderNumber(db, bookId)` helper in `db.ts` that does `SELECT COUNT(*) FROM books WHERE id <= ?` — matches `books.length - i` since the list is ordered `id DESC` (oldest = 1).

Either works; B is cheaper and easier to test.

## Styling

All new styles go in `src/styles.ts`. Reuse existing CSS variables (`--bg-card`, `--primary`, `--accent`, `--text-muted`, `--border`, `--radius`, `--radius-sm`). New variables only if needed for the paper background — prefer inline values to keep the variable list short.

**New class names** (under a `/* Book detail (redesigned) */` section):

- `.book-paper` — the cream-paper container with ruled lines.
- `.book-hero` — flex container for the two-column hero.
- `.book-hero-meta` — flex column for the right side, with `margin-top: auto` on the picker block.
- `.book-eyebrow` — monospace uppercase label (reusable in both hero and ratings).
- `.book-hero-title`, `.book-hero-author` — Georgia serif title + italic author.
- `.book-picker` — 64px avatar + label/name block.
- `.book-picker-avatar` — circular, white ring, shadow.
- `.verdicts-header`, `.verdicts-avg`, `.your-verdict`, `.verdict-stamp`, `.verdict-stamp.pending` — ratings block.

**Old class names to remove** (or repurpose if they map cleanly): `.book-detail`, `.book-detail-cover`, `.book-detail-meta`, `.book-detail-title`, `.book-detail-author`, `.book-detail-picker`, `.book-detail-avatar`, `.book-ratings`, `.ratings-header`, `.ratings-avg`, `.my-rating`, `.my-rating-label`, `.star-buttons`, `.star-btn`, `.star-clear`, `.ratings-list`, `.rating-row`, `.rating-who`, `.rating-avatar`, `.rating-stars`, `.rating-empty`, `.ratings-locked`. The `.star` / `.star.on` / `.star.off` classes are reused on `/profile/*` and the dashboard — leave them.

The `.star-btn`, `.star-clear`, and locked-state styles still need to exist; rename or keep — implementer's call.

## Markup changes

All template code is inline in `src/index.ts` at the `app.get('/books/:id')` handler (lines ~187–293). The redesign rewrites just that one handler's HTML body — no other file's markup is touched.

## Out of scope

Per user direction, the following are explicitly **not** part of this redesign:

- Picker's "why I chose this" note
- Pages / year / genre stats strip
- Member one-line takes on each rating
- Adjacent-book timeline navigation in the footer

These can be revisited later. Adding any of them would require a new schema column or table.

## Testing

- Manual visual check at desktop (>600px) and mobile (≤600px) widths.
- Rate / unrate / re-rate flow still works (form posts unchanged).
- Lock state (not yet rated) still hides member ratings.
- A book with no ratings yet renders without errors (no average shown, no member stamps).
- A book where some members haven't rated shows them as "awaiting" stamps.

## Reference

Visual mockup: `.superpowers/brainstorm/24920-1779316835/content/final-combined-v2.html`
