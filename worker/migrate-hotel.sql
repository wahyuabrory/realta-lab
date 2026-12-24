-- Safe migration from the single-hotel `state` table (id = 1) to the multi-hotel `hotel` table.
-- Run once on an existing D1 database before deploying the two-hotel build:
--   npx wrangler d1 execute realta-lab --remote --file=worker/migrate-hotel.sql
CREATE TABLE IF NOT EXISTS hotel (id TEXT PRIMARY KEY, v INTEGER NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tries (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
INSERT OR IGNORE INTO hotel (id, v, data, at)
  SELECT 'sample', v, data, at FROM state WHERE id = 1;
