# Books List Redesign — Library Checkout Card

## Goal

Improve the visual design of the `/books` list so each entry shows the book's place in the club's reading order, a real cover image, and prominently credits the member who picked it.

User asks: bigger picker photo, picker name visible, order number for each book, mobile-friendly.

## Visual direction

**Library checkout card** aesthetic, on a soft cream paper background (`#fefcf6`):

- A "rubber stamped" serial number in italic Georgia, slightly rotated, with a small italic "N°" prefix in the gold accent above the numeral.
- A vertical dashed "punch-hole" line on the left edge, evoking a real library card.
- The book cover image rendered as a slightly tilted thumbnail with layered shadow.
- The picker on the right as a "borrower" — larger circular avatar with a double-ring frame and the picker's name set in italic Georgia (signature feel), with a small uppercase "picked by" label above.
- A dashed vertical separator between the main content and the picker, like a perforation.

## Layout

Single horizontal row per book, with three clickable regions:

```
| [stamp №12] | [cover] [Title / Author]         | [avatar] [picked by / Name] |
       ↑                       ↑                          ↑
  decorative          → /books/:id                 → /profile/:username
```

- Outer wrapper is non-clickable (the stamp lives there so the rotation doesn't add a hover region by itself).
- The main area (cover + title/author) is one anchor → book detail page.
- The picker area (avatar + name) is a separate anchor → picker's profile page.

## Ordering

Books come from `getBooks()` ordered by `id DESC` (newest first). Display the position so the **first book ever read is №01** and the most recent is №N (where N = `books.length`). Compute as `books.length - index`, zero-pad to two digits for visual consistency.

## Mobile behavior

- **≥481px**: full layout as above. Cover 56×84, avatar 62px, stamp numeral ~2.4rem.
- **≤480px**: scale down — cover 42×63, avatar 50px, stamp numeral ~1.85rem, tighter padding.
- **≤380px**: hide the picker's text meta (`picked by` + name); keep only the avatar to preserve breathing room. Name remains discoverable via avatar's `alt` and the link target.

## Files to change

- `src/index.ts` — `/books` route markup (already in place; verify it matches the spec).
- `src/styles.ts` — replace `.book-row*` rules with the new library-card styles; remove the gradient background in favor of flat `#fefcf6`.

## Out of scope

- Profile page book list (`/profile/:username`) keeps its current minimal style.
- Book detail page (`/books/:id`) is not touched.
- No database, schema, or query changes.

## Acceptance

- The `/books` page renders one row per book with: №NN stamp, cover image (or initial placeholder), title, author, picker avatar (≥56px on desktop), picker name.
- Order numbers run №N at the top down to №01 at the bottom.
- Layout holds at 375px width without horizontal scroll or text wrap that breaks the row height.
- No regressions to the profile page or book detail page.
