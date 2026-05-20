# Books List Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the `/books` list redesign so it matches the approved spec — library-checkout-card style with a flat soft-cream background instead of a gradient.

**Architecture:** The markup in `src/index.ts` and the new `.book-row*` classes in `src/styles.ts` already match the approved spec from earlier iteration. Only one delta remains: the card background is a gradient and needs to be a flat `#fefcf6`. Verification is manual against the running dev server (no test framework configured in this project).

**Tech Stack:** Cloudflare Workers, Hono, plain HTML + CSS template strings. No build step for styles; CSS is served from `src/styles.ts` via the `/styles.css` route.

---

## Pre-flight verification

Before changing anything, confirm the rest of the design is in place so this plan stays a one-line change.

- [ ] **Step 0a: Confirm `/books` markup uses the new classes**

Run: `grep -c "book-row-stamp" /Users/mack/Developer/book-club-wrapped/src/index.ts`
Expected: `1` or more (the new stamp markup is in the `/books` route).

- [ ] **Step 0b: Confirm `.book-row` styles exist**

Run: `grep -c "book-row-stamp-num" /Users/mack/Developer/book-club-wrapped/src/styles.ts`
Expected: `2` or more (one rule + one mobile override).

If either grep returns 0, stop and revisit the spec — the prior in-session edits did not land.

---

## Task 1: Replace the gradient background with flat soft cream

**Files:**
- Modify: `src/styles.ts` (the `.book-row` background declaration)

- [ ] **Step 1: Make the edit**

In `src/styles.ts`, locate the `.book-row` rule (inside the `Books list: library checkout card` section). Replace the two-line `background` declaration with a single flat color.

Find:
```css
.book-row {
  display: flex;
  align-items: stretch;
  background:
    linear-gradient(180deg, #fefcf6 0%, #f7f1e3 100%);
  border-radius: 6px;
```

Replace with:
```css
.book-row {
  display: flex;
  align-items: stretch;
  background: #fefcf6;
  border-radius: 6px;
```

This is the only code change required by the spec.

- [ ] **Step 2: Verify in the browser**

Start the dev server (if not already running):

```bash
npm run dev
```

Then sign in as `mack` / `mack` at `http://localhost:8787/login` and navigate to `/books`. Confirm:

- Card background is a single flat cream (no top-to-bottom shading).
- Each row shows: rotated `№NN` stamp on the left (gold prefix, brown italic numeral), tilted cover thumbnail, title + author, dashed vertical separator, larger picker avatar with double-ring, italic Georgia picker name with small uppercase "picked by" label above.
- Top row's stamp reads the total number of books in the seed (currently `№12`), bottom row reads `№01`.
- Hover lifts the row and the dashed left-edge perforation stays visible.

- [ ] **Step 3: Verify mobile layout**

Open browser devtools and switch to a 375px viewport (iPhone SE).

- All four elements (stamp, cover, title/author, picker face + name) stay on one row without horizontal scroll.
- Narrow it to 360px and confirm the picker's "picked by" label + name collapse, leaving only the avatar visible.

- [ ] **Step 4: Cross-check the profile page is untouched**

Navigate to `/profile/mack`. The profile page's "Picks" list should still render with its existing minimal book cards. No `book-row-*` styling should leak into it.

---

## Self-review against the spec

Spec requirement → implementing task:

- Stamp + italic Georgia numeral with gold N° prefix → already in `.book-row-stamp*` rules (pre-flight 0b).
- Dashed punch-hole left edge → `.book-row::before` rule (already present).
- Cover thumbnail with tilt + layered shadow → `.book-row-cover` (already present).
- Larger picker avatar with double-ring + italic Georgia name → `.book-row-picker*` (already present).
- Dashed separator before the picker → `.book-row-picker::before` (already present).
- Order numbers run №N (top) to №01 (bottom) → `books.length - i` in `src/index.ts:152` (already present).
- Mobile ≤480px sizing + ≤380px collapse → `@media` blocks (already present).
- **Flat `#fefcf6` background instead of gradient → Task 1.**

No gaps. No placeholder steps. No code references to undefined symbols.

---

## Done criteria

- Single-line CSS change committed (or staged) on `main`.
- Manual visual confirmation against the spec on desktop and 375px mobile.
- Profile page unchanged.
