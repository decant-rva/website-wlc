-- The items a visitor picked around the site, as a JSON list (server/lib/quote-items.js).
-- Empty for a request with none, and for every request from before the cart.
ALTER TABLE quote_submissions ADD COLUMN IF NOT EXISTS items TEXT NOT NULL DEFAULT '';
