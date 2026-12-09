-- Persist moderation evidence and daily race engagement totals.
CREATE TABLE evidence (request_id TEXT PRIMARY KEY, mime TEXT NOT NULL, content TEXT NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX one_active_rating ON request(uid,race) WHERE kind='review' AND state!='rejected' AND json_extract(payload,'$.rating')>0;
--> statement-breakpoint
CREATE UNIQUE INDEX one_race_owner ON request(race) WHERE kind='claim' AND state='approved';
--> statement-breakpoint
CREATE TABLE engagement (race TEXT NOT NULL, day TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, entries INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(race,day));
