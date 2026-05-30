-- Seed users with pre-hashed passwords
-- Passwords are hashed using SHA-256 with "username:password" format
-- Password = username for each user

INSERT INTO users (username, password_hash, display_name, avatar_url, era_joined) VALUES
  ('erik',  '1576be387e9e677a351b6089e999e439b8be179d5d22f2bc8619bdcf76fe5b6b', 'Erik',  '/images/erik.png',  2),
  ('mack',  '7241bebc5cb5555ef630f68eb793854fda93fda31bdab917bfdbe960346654d7', 'Mack',  '/images/mack.png',  1),
  ('haydn', 'a321d8ba77107e7e0f497ab25cb18bc776b2166574836a94928b03507e76cb6d', 'Haydn', '/images/haydn.png', 1),
  ('will',  '708268c0d22e960bc42096f3113b12481643c7d4feaab54c6858f378af762e5c', 'Will',  '/images/will.png',  1),
  ('riley', '40733e204dada308aaee92b09216251e526e217330682849d3a2c49ed344d4d1', 'Riley', '/images/riley.png', 3);

-- Reading eras
INSERT INTO eras (id, name, ordinal) VALUES
  (1, 'Pre-Erik Era', 1),
  (2, 'Pre-Riley Era', 2),
  (3, 'Current Era', 3);

-- Books (added_by: erik=1, mack=2, haydn=3, will=4, riley=5)
-- Cover images live under public/images/covers/ and are served as static assets.
-- read_date and year_published populated for 2026 wrapped eligibility.
INSERT INTO books (title, author, cover_url, added_by, status, read_date, year_published, era_id) VALUES
  ('We Were Eight Years in Power', 'Ta-Nehisi Coates', '/images/covers/we-were-eight-years-in-power.jpg', 3, 'completed', '2026-01-15', 2017, 2),
  ('Lamb', 'Christopher Moore', '/images/covers/lamb.jpg', 1, 'completed', '2026-02-15', 2002, 2),
  ('The Fisherman', 'John Langan', '/images/covers/the-fisherman.jpg', 4, 'completed', '2026-03-15', 2016, 2),
  ('Solaris', 'Stanisław Lem', '/images/covers/solaris.jpg', 2, 'completed', '2026-04-15', 1961, 2),
  ('Notes from Underground', 'Fyodor Dostoevsky', '/images/covers/notes-from-underground.jpg', 3, 'completed', '2026-05-15', 1864, 2),
  ('Kitchen Confidential', 'Anthony Bourdain', '/images/covers/kitchen-confidential.jpg', 1, 'completed', '2026-06-15', 2000, 2),
  ('The Brief and Frightening Reign of Phil', 'George Saunders', '/images/covers/the-brief-and-frightening-reign-of-phil.jpg', 4, 'completed', '2026-07-15', 2005, 2),
  ('If on a Winter''s Night a Traveler', 'Italo Calvino', '/images/covers/if-on-a-winters-night-a-traveler.jpg', 2, 'completed', '2026-08-15', 1979, 2),
  ('Wuthering Heights', 'Emily Brontë', '/images/covers/wuthering-heights.jpg', 3, 'completed', '2026-09-15', 1847, 2),
  ('There Is No Antimemetics Division', 'qntm', '/images/covers/there-is-no-antimemetics-division.jpg', 1, 'completed', '2026-10-15', 2021, 2),
  ('The Lathe of Heaven', 'Ursula K. Le Guin', '/images/covers/the-lathe-of-heaven.jpg', 4, 'completed', '2026-11-15', 1971, 2),
  ('Martyr!', 'Kaveh Akbar', '/images/covers/martyr.jpg', 2, 'completed', '2026-12-15', 2024, 2),
  ('The Way of Kings', 'Brandon Sanderson', '/images/covers/the-way-of-kings.jpg', 3, 'completed', NULL, 2010, 1),
  ('Glorious Exploits', 'Ferdia Lennon', '/images/covers/glorious-exploits.jpg', 2, 'completed', NULL, 2024, 1),
  ('Fahrenheit 451', 'Ray Bradbury', '/images/covers/fahrenheit-451.jpg', 4, 'completed', NULL, 1953, 1),
  ('Lightbreakers: A Novel', 'Aja Gabel', '/images/covers/lightbreakers.jpg', 5, 'upcoming', NULL, 2025, 3);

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
