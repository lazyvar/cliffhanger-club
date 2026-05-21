-- Seed users with pre-hashed passwords
-- Passwords are hashed using SHA-256 with "username:password" format
-- Password = username for each user

INSERT INTO users (username, password_hash, display_name, avatar_url) VALUES
  ('erik', '1576be387e9e677a351b6089e999e439b8be179d5d22f2bc8619bdcf76fe5b6b', 'Erik', '/images/erik.png'),
  ('mack', '7241bebc5cb5555ef630f68eb793854fda93fda31bdab917bfdbe960346654d7', 'Mack', '/images/mack.png'),
  ('haydn', 'a321d8ba77107e7e0f497ab25cb18bc776b2166574836a94928b03507e76cb6d', 'Haydn', '/images/haydn.png'),
  ('will', '708268c0d22e960bc42096f3113b12481643c7d4feaab54c6858f378af762e5c', 'Will', '/images/will.png');

-- Books (added_by: erik=1, mack=2, haydn=3, will=4)
-- Cover images live under public/images/covers/ and are served as static assets.
-- read_date and year_published populated for 2026 wrapped eligibility.
INSERT INTO books (title, author, cover_url, added_by, status, read_date, year_published) VALUES
  ('We Were Eight Years in Power', 'Ta-Nehisi Coates', '/images/covers/we-were-eight-years-in-power.jpg', 3, 'completed', '2026-01-15', 2017),
  ('Lamb', 'Christopher Moore', '/images/covers/lamb.jpg', 1, 'completed', '2026-02-15', 2002),
  ('The Fisherman', 'John Langan', '/images/covers/the-fisherman.jpg', 4, 'completed', '2026-03-15', 2016),
  ('Solaris', 'Stanisław Lem', '/images/covers/solaris.jpg', 2, 'completed', '2026-04-15', 1961),
  ('Notes from Underground', 'Fyodor Dostoevsky', '/images/covers/notes-from-underground.jpg', 3, 'completed', '2026-05-15', 1864),
  ('Kitchen Confidential', 'Anthony Bourdain', '/images/covers/kitchen-confidential.jpg', 1, 'completed', '2026-06-15', 2000),
  ('The Brief and Frightening Reign of Phil', 'George Saunders', '/images/covers/the-brief-and-frightening-reign-of-phil.jpg', 4, 'completed', '2026-07-15', 2005),
  ('If on a Winter''s Night a Traveler', 'Italo Calvino', '/images/covers/if-on-a-winters-night-a-traveler.jpg', 2, 'completed', '2026-08-15', 1979),
  ('Wuthering Heights', 'Emily Brontë', '/images/covers/wuthering-heights.jpg', 3, 'completed', '2026-09-15', 1847),
  ('There Is No Antimemetics Division', 'qntm', '/images/covers/there-is-no-antimemetics-division.jpg', 1, 'completed', '2026-10-15', 2021),
  ('The Lathe of Heaven', 'Ursula K. Le Guin', '/images/covers/the-lathe-of-heaven.jpg', 4, 'completed', '2026-11-15', 1971),
  ('Martyr!', 'Kaveh Akbar', '/images/covers/martyr.jpg', 2, 'completed', '2026-12-15', 2024);

-- 2026 ballot questions in deck order
-- Positions 1-9 are book_pick, 10-11 member_pick, 12-13 short_text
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
