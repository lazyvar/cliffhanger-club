-- Populate book cover URLs to point at locally-hosted images in public/images/covers/.
-- Apply with:
--   wrangler d1 execute book-club-db --local --file=./migrations/0001_book_covers.sql
--   wrangler d1 execute book-club-db         --file=./migrations/0001_book_covers.sql

UPDATE books SET cover_url = '/images/covers/we-were-eight-years-in-power.jpg'         WHERE title = 'We Were Eight Years in Power';
UPDATE books SET cover_url = '/images/covers/lamb.jpg'                                 WHERE title = 'Lamb';
UPDATE books SET cover_url = '/images/covers/the-fisherman.jpg'                        WHERE title = 'The Fisherman';
UPDATE books SET cover_url = '/images/covers/solaris.jpg'                              WHERE title = 'Solaris';
UPDATE books SET cover_url = '/images/covers/notes-from-underground.jpg'               WHERE title = 'Notes from Underground';
UPDATE books SET cover_url = '/images/covers/kitchen-confidential.jpg'                 WHERE title = 'Kitchen Confidential';
UPDATE books SET cover_url = '/images/covers/the-brief-and-frightening-reign-of-phil.jpg' WHERE title = 'The Brief and Frightening Reign of Phil';
UPDATE books SET cover_url = '/images/covers/if-on-a-winters-night-a-traveler.jpg'     WHERE title = 'If on a Winter''s Night a Traveler';
UPDATE books SET cover_url = '/images/covers/wuthering-heights.jpg'                    WHERE title = 'Wuthering Heights';
UPDATE books SET cover_url = '/images/covers/there-is-no-antimemetics-division.jpg'    WHERE title = 'There Is No Antimemetics Division';
UPDATE books SET cover_url = '/images/covers/the-lathe-of-heaven.jpg'                  WHERE title = 'The Lathe of Heaven';
UPDATE books SET cover_url = '/images/covers/martyr.jpg'                               WHERE title = 'Martyr!';
