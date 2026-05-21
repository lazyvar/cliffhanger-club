-- Wrapped 2026 reset.
-- Year is now hardcoded in code, not in settings.
-- Drops all 2024 ballot data and re-seeds questions for 2026
-- (with "Best book pick of the year" replaced by "Most likely to derail discussion").
-- Shifts existing books' read_date to 2026 so they're eligible for the 2026 ballot.

DELETE FROM ballot_submissions;
DELETE FROM ballot_answers;
DELETE FROM ballot_questions;

DELETE FROM settings WHERE key='wrapped_year';

UPDATE books SET read_date='2026-01-15' WHERE id=1;
UPDATE books SET read_date='2026-02-15' WHERE id=2;
UPDATE books SET read_date='2026-03-15' WHERE id=3;
UPDATE books SET read_date='2026-04-15' WHERE id=4;
UPDATE books SET read_date='2026-05-15' WHERE id=5;
UPDATE books SET read_date='2026-06-15' WHERE id=6;
UPDATE books SET read_date='2026-07-15' WHERE id=7;
UPDATE books SET read_date='2026-08-15' WHERE id=8;
UPDATE books SET read_date='2026-09-15' WHERE id=9;
UPDATE books SET read_date='2026-10-15' WHERE id=10;

INSERT INTO ballot_questions (year, position, question_type, emoji, title, hint) VALUES
  (2026, 1, 'book_pick',   '📖', 'Favorite book of the year',     'pick the one you loved most'),
  (2026, 2, 'book_pick',   '💬', 'Best discussion',                'the one that lit up the meetup'),
  (2026, 3, 'book_pick',   '🪨', 'Hardest read',                   'the slog'),
  (2026, 4, 'book_pick',   '😲', 'Most surprising',                'expected one thing, got another'),
  (2026, 5, 'book_pick',   '♻️', 'Most likely to reread',         'you''d open it again tomorrow'),
  (2026, 6, 'book_pick',   '😂', 'Funniest',                       'made you laugh out loud'),
  (2026, 7, 'book_pick',   '🎬', 'Best ending',                    'stuck the landing'),
  (2026, 8, 'book_pick',   '🧑', 'Best protagonist',               'main character you''d want to hang out with'),
  (2026, 9, 'book_pick',   '😈', 'Best villain or antagonist',     'character you loved to hate'),
  (2026, 10, 'member_pick', '🚂', 'Most likely to derail discussion', 'the tangent champion'),
  (2026, 11, 'member_pick', '🔥', 'Hottest take of the year',       'who had the spiciest opinion'),
  (2026, 12, 'short_text',  '✍️', 'Best line or quote',             'one sentence from this year''s reading'),
  (2026, 13, 'short_text',  '📝', 'Word of the year',               'one word that captures your reading year');
