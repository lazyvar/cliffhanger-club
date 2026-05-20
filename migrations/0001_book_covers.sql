-- Populate book cover URLs from OpenLibrary for existing rows.
-- Apply with:
--   wrangler d1 execute book-club-db --local  --file=./migrations/0001_book_covers.sql
--   wrangler d1 execute book-club-db          --file=./migrations/0001_book_covers.sql

UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12300344-L.jpg' WHERE title = 'We Were Eight Years in Power';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/237949-L.jpg'   WHERE title = 'Lamb';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/7444961-L.jpg'  WHERE title = 'The Fisherman';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12313764-L.jpg' WHERE title = 'Solaris';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/6908257-L.jpg'  WHERE title = 'Notes from Underground';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/843879-L.jpg'   WHERE title = 'Kitchen Confidential';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/8335334-L.jpg'  WHERE title = 'The Brief and Frightening Reign of Phil';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12007967-L.jpg' WHERE title = 'If on a Winter''s Night a Traveler';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12818862-L.jpg' WHERE title = 'Wuthering Heights';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/11457905-L.jpg' WHERE title = 'There Is No Antimemetics Division';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/26458-L.jpg'    WHERE title = 'The Lathe of Heaven';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/14562207-L.jpg' WHERE title = 'Martyr!';
