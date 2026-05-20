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
