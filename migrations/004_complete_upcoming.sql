-- Mark the two formerly-upcoming books as completed for 2026 so they're
-- eligible on the ballot. Pre-release: everything is a 2026 read.

UPDATE books SET status='completed', read_date='2026-11-15' WHERE id=11;
UPDATE books SET status='completed', read_date='2026-12-15' WHERE id=12;
