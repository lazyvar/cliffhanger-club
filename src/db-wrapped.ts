import { Member } from './db';

// ----- Setting keys -----

export const SETTING_WRAPPED_YEAR = 'wrapped_year';
export const SETTING_BALLOT_OPEN = 'ballot_open';
export const SETTING_REVEAL_UNLOCKED = 'reveal_unlocked';

// ----- Settings helpers -----

export async function getWrappedYear(db: D1Database): Promise<number> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_WRAPPED_YEAR).first<{ value: string }>();
  return row ? parseInt(row.value, 10) : new Date().getFullYear();
}

export async function setWrappedYear(db: D1Database, year: number): Promise<void> {
  await db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).bind(SETTING_WRAPPED_YEAR, String(year)).run();
}

export async function isBallotOpen(db: D1Database): Promise<boolean> {
  const row = await db.prepare('SELECT value FROM settings WHERE key = ?')
    .bind(SETTING_BALLOT_OPEN).first<{ value: string }>();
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

export async function getAllBallotMembers(db: D1Database): Promise<BallotMember[]> {
  const result = await db.prepare(
    'SELECT id, username, display_name, avatar_url FROM users ORDER BY display_name'
  ).all<BallotMember>();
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
  const result = await db.prepare(`
    SELECT u.id AS user_id, u.username, u.display_name, u.avatar_url,
           CASE WHEN s.user_id IS NULL THEN 0 ELSE 1 END AS submitted_int
    FROM users u
    LEFT JOIN ballot_submissions s ON s.user_id = u.id AND s.year = ?
    ORDER BY u.display_name
  `).bind(year).all<{ user_id: number; username: string; display_name: string; avatar_url: string; submitted_int: number }>();
  return (result.results ?? []).map(r => ({
    user_id: r.user_id,
    username: r.username,
    display_name: r.display_name,
    avatar_url: r.avatar_url,
    submitted: r.submitted_int === 1,
  }));
}
