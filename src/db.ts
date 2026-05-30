export interface Member {
  username: string;
  display_name: string;
  avatar_url: string;
}

// Get all members for login page
export async function getAllMembers(db: D1Database): Promise<Member[]> {
  const result = await db.prepare(
    'SELECT username, display_name, avatar_url FROM users ORDER BY display_name'
  ).all<Member>();
  return result.results || [];
}

// Book interface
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

// Get all books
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

// Get single book by ID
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

// Get books by user
export async function getBooksByUser(db: D1Database, username: string): Promise<Book[]> {
  const result = await db.prepare(`
    SELECT b.*
    FROM books b
    JOIN users u ON u.id = b.added_by
    WHERE u.username = ?
    ORDER BY b.id DESC
  `).bind(username).all<Book>();
  return result.results || [];
}

// Get user by username
export async function getUserByUsername(db: D1Database, username: string): Promise<Member | null> {
  const result = await db.prepare(
    'SELECT username, display_name, avatar_url FROM users WHERE username = ?'
  ).bind(username).first<Member>();
  return result || null;
}

export interface MemberRating {
  user_id: number;
  username: string;
  display_name: string;
  avatar_url: string;
  rating: number | null;
}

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

// Upsert a user's rating for a book
export async function setBookRating(
  db: D1Database,
  bookId: number,
  userId: number,
  rating: number
): Promise<void> {
  await db.prepare(`
    INSERT INTO book_ratings (book_id, user_id, rating)
    VALUES (?, ?, ?)
    ON CONFLICT(book_id, user_id)
    DO UPDATE SET rating = excluded.rating, created_at = CURRENT_TIMESTAMP
  `).bind(bookId, userId, rating).run();
}

// Remove a user's rating for a book
export async function clearBookRating(
  db: D1Database,
  bookId: number,
  userId: number
): Promise<void> {
  await db.prepare('DELETE FROM book_ratings WHERE book_id = ? AND user_id = ?')
    .bind(bookId, userId).run();
}
