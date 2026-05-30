import { Member } from './db';

// ----- Setting keys -----

export const SETTING_BALLOT_OPEN = 'ballot_open';
export const SETTING_BALLOT_LOCKED = 'ballot_locked';
export const SETTING_REVEAL_UNLOCKED = 'reveal_unlocked';

export const WRAPPED_YEAR = 2026;

// ----- Settings helpers -----

export async function getWrappedYear(_db: D1Database): Promise<number> {
  return WRAPPED_YEAR;
}

export async function isBallotOpen(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_BALLOT_OPEN).first<{ value: string }>();
  return row?.value === 'true';
}

export async function isBallotLocked(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_BALLOT_LOCKED).first<{ value: string }>();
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

export async function getAllBallotMembers(db: D1Database, year: number): Promise<BallotMember[]> {
  // Scope to members who had joined by this wrapped year: cap at the highest era
  // ordinal among the year's completed books. NULL era_joined = founding member
  // (ordinal 1). No completed books for the year → cap 999 (include everyone).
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
  // Same era scoping as getAllBallotMembers: only members who'd joined by this year.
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
