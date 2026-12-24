CREATE TABLE IF NOT EXISTS hotel (id TEXT PRIMARY KEY, v INTEGER NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tries (ip TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
-- pass is a keyed hash. hotels is a list of hotel ids with a space between them. The admin has no row
CREATE TABLE IF NOT EXISTS user (name TEXT PRIMARY KEY, pass TEXT NOT NULL, hotels TEXT NOT NULL, off INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL);
