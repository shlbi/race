/* Ordered PostgreSQL migrations for the race service. Applied versions are recorded atomically. */
export const migrations = [
  {
    version: 1,
    sql: `
      CREATE TABLE race_feed (id TEXT PRIMARY KEY, payload JSON NOT NULL, fetched_at TEXT NOT NULL);
      CREATE TABLE race_override (id TEXT PRIMARY KEY, payload JSON NOT NULL);
      CREATE TABLE passport (uid TEXT PRIMARY KEY, payload JSON NOT NULL);
      CREATE TABLE favorite (uid TEXT NOT NULL, race TEXT NOT NULL, alerts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,race));
      CREATE TABLE race_change (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, race TEXT NOT NULL, fields TEXT NOT NULL, created TEXT NOT NULL);
      CREATE INDEX race_change_race ON race_change(race,created);
      CREATE TABLE request (
        id TEXT PRIMARY KEY, uid TEXT NOT NULL, kind TEXT NOT NULL, race TEXT, payload JSON NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending', created TEXT NOT NULL, reviewed TEXT, reviewer TEXT
      );
      CREATE INDEX request_user ON request(uid,created);
      CREATE UNIQUE INDEX one_active_rating ON request(uid,race) WHERE kind='review' AND state!='rejected' AND CAST(payload ->> 'rating' AS REAL)>0;
      CREATE UNIQUE INDEX one_race_owner ON request(race) WHERE kind='claim' AND state='approved';
      CREATE TABLE partner_key (hash TEXT PRIMARY KEY, label TEXT NOT NULL, scope TEXT NOT NULL, tier TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL);
      CREATE TABLE partner_usage (hash TEXT NOT NULL, day TEXT NOT NULL, calls INTEGER NOT NULL, PRIMARY KEY(hash,day));
      CREATE TABLE api_log (id TEXT PRIMARY KEY, hash TEXT NOT NULL, path TEXT NOT NULL, created TEXT NOT NULL);
      CREATE TABLE sync_run (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, source TEXT NOT NULL, received INTEGER NOT NULL, changed INTEGER NOT NULL, created TEXT NOT NULL);
      CREATE TABLE sync_gate (channel TEXT PRIMARY KEY, stamp BIGINT NOT NULL);
      CREATE TABLE provider_lease (id TEXT PRIMARY KEY, owner TEXT NOT NULL, expires BIGINT NOT NULL);
      CREATE TABLE evidence (request_id TEXT PRIMARY KEY, mime TEXT NOT NULL, content TEXT NOT NULL);
      CREATE TABLE engagement (race TEXT NOT NULL, day TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, entries INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(race,day));
      CREATE TABLE mailed (uid TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY(uid,day));
    `,
  },
];
