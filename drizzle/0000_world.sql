-- Create catalog overlays, athlete records, moderation, partner access and refresh history.
CREATE TABLE race_feed (id TEXT PRIMARY KEY, payload TEXT NOT NULL, fetched_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE race_override (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE passport (uid TEXT PRIMARY KEY, payload TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE favorite (uid TEXT NOT NULL, race TEXT NOT NULL, alerts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,race));
--> statement-breakpoint
CREATE TABLE race_change (id INTEGER PRIMARY KEY AUTOINCREMENT, race TEXT NOT NULL, fields TEXT NOT NULL, created TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX race_change_race ON race_change(race,created);
--> statement-breakpoint
CREATE TABLE request (id TEXT PRIMARY KEY, uid TEXT NOT NULL, kind TEXT NOT NULL, race TEXT, payload TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', created TEXT NOT NULL, reviewed TEXT, reviewer TEXT);
--> statement-breakpoint
CREATE INDEX request_user ON request(uid,created);
--> statement-breakpoint
CREATE TABLE partner_key (hash TEXT PRIMARY KEY, label TEXT NOT NULL, scope TEXT NOT NULL, tier TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE partner_usage (hash TEXT NOT NULL, day TEXT NOT NULL, calls INTEGER NOT NULL, PRIMARY KEY(hash,day));
--> statement-breakpoint
CREATE TABLE api_log (id TEXT PRIMARY KEY, hash TEXT NOT NULL, path TEXT NOT NULL, created TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE sync_run (id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, received INTEGER NOT NULL, changed INTEGER NOT NULL, created TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE sync_gate (channel TEXT PRIMARY KEY, stamp INTEGER NOT NULL);
