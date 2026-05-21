-- Backfill cover_url on the 10 existing books, and add the 2 upcoming books
-- that exist in seed.sql but were never inserted on remote.

UPDATE books SET cover_url='/images/covers/we-were-eight-years-in-power.jpg' WHERE id=1;
UPDATE books SET cover_url='/images/covers/lamb.jpg' WHERE id=2;
UPDATE books SET cover_url='/images/covers/the-fisherman.jpg' WHERE id=3;
UPDATE books SET cover_url='/images/covers/solaris.jpg' WHERE id=4;
UPDATE books SET cover_url='/images/covers/notes-from-underground.jpg' WHERE id=5;
UPDATE books SET cover_url='/images/covers/kitchen-confidential.jpg' WHERE id=6;
UPDATE books SET cover_url='/images/covers/the-brief-and-frightening-reign-of-phil.jpg' WHERE id=7;
UPDATE books SET cover_url='/images/covers/if-on-a-winters-night-a-traveler.jpg' WHERE id=8;
UPDATE books SET cover_url='/images/covers/wuthering-heights.jpg' WHERE id=9;
UPDATE books SET cover_url='/images/covers/there-is-no-antimemetics-division.jpg' WHERE id=10;

INSERT INTO books (title, author, cover_url, added_by, status, read_date, year_published) VALUES
  ('The Lathe of Heaven', 'Ursula K. Le Guin', '/images/covers/the-lathe-of-heaven.jpg', 4, 'upcoming', NULL, 1971),
  ('Martyr!', 'Kaveh Akbar', '/images/covers/martyr.jpg', 2, 'upcoming', NULL, 2024);
