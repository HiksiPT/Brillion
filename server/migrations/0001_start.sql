CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, low TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, pass TEXT NOT NULL, code TEXT NOT NULL, day INTEGER NOT NULL);
CREATE INDEX users_day ON users (day);
CREATE TABLE sessions (id TEXT PRIMARY KEY, user TEXT NOT NULL, ends INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions (user);
CREATE TABLE saves (user TEXT NOT NULL, name TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (user, name)) WITHOUT ROWID;
CREATE TABLE scores (user TEXT NOT NULL, day INTEGER NOT NULL, s INTEGER NOT NULL, PRIMARY KEY (user, day)) WITHOUT ROWID;
-- How many people got each score, kept up to date so the graph never has to read every score
CREATE TABLE hist (day INTEGER NOT NULL, s INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, s)) WITHOUT ROWID;
CREATE TRIGGER score_in AFTER INSERT ON scores BEGIN INSERT INTO hist VALUES (new.day, new.s, 1) ON CONFLICT DO UPDATE SET n = n + 1; END;
CREATE TRIGGER score_out AFTER DELETE ON scores BEGIN UPDATE hist SET n = n - 1 WHERE day = old.day AND s = old.s; END;
CREATE TABLE feedback (id INTEGER PRIMARY KEY, k TEXT NOT NULL, t TEXT NOT NULL, at INTEGER NOT NULL);
-- Traffic: totals per day, plus today's visitors as salted hashes that are deleted within two days
CREATE TABLE traffic (day INTEGER NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, k)) WITHOUT ROWID;
CREATE TABLE visitors (day INTEGER NOT NULL, h TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (day, h)) WITHOUT ROWID;
CREATE TRIGGER visitor_in AFTER INSERT ON visitors BEGIN INSERT INTO traffic VALUES (new.day, 'people', 1) ON CONFLICT DO UPDATE SET n = n + 1; END;
CREATE TABLE salts (day INTEGER PRIMARY KEY, salt TEXT NOT NULL);
CREATE TABLE tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, ends INTEGER NOT NULL) WITHOUT ROWID;
