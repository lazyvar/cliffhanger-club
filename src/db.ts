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
}

export interface BookWithUser extends Book {
  added_by_name: string;
  added_by_avatar: string;
}

// Get all books
export async function getBooks(db: D1Database): Promise<BookWithUser[]> {
  const result = await db.prepare(`
    SELECT b.*, u.display_name as added_by_name, u.avatar_url as added_by_avatar
    FROM books b
    JOIN users u ON u.id = b.added_by
    ORDER BY b.id DESC
  `).all<BookWithUser>();
  return result.results || [];
}

// Get single book by ID
export async function getBookById(db: D1Database, id: number): Promise<BookWithUser | null> {
  const result = await db.prepare(`
    SELECT b.*, u.display_name as added_by_name, u.avatar_url as added_by_avatar
    FROM books b
    JOIN users u ON u.id = b.added_by
    WHERE b.id = ?
  `).bind(id).first<BookWithUser>();
  return result || null;
}

// Get the catalog order number for a book (1 = oldest, N = newest).
// Matches the `books.length - i` numbering used by the books list, since
// getBooks orders by id DESC.
export async function getBookOrderNumber(db: D1Database, bookId: number): Promise<number> {
  const row = await db.prepare(`
    SELECT COUNT(*) AS n FROM books WHERE id <= ?
  `).bind(bookId).first<{ n: number }>();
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

// Get one rating row per member for a given book (null rating if they haven't rated yet)
export async function getRatingsForBook(db: D1Database, bookId: number): Promise<MemberRating[]> {
  const result = await db.prepare(`
    SELECT u.id as user_id, u.username, u.display_name, u.avatar_url, r.rating
    FROM users u
    LEFT JOIN book_ratings r ON r.user_id = u.id AND r.book_id = ?
    ORDER BY u.display_name
  `).bind(bookId).all<MemberRating>();
  return result.results || [];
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
