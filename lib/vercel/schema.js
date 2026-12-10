/* Ordered PostgreSQL migrations for the race service. Applied versions are recorded atomically. */
import launchCatalog from "../world/catalog.json" with { type: "json" };

export const appTables = [
  "race_feed", "race_override", "passport", "favorite", "race_change", "request",
  "partner_key", "partner_usage", "api_log", "sync_run", "sync_gate", "provider_lease",
  "evidence", "engagement", "mailed",
];

// Move an existing installation with ALTER TABLE so row identities, indexes, sequences and data survive.
// The old migrations ledger identifies this app's tables in the connection's previous search path.
export const selectPrivateSchema = `
  CREATE SCHEMA IF NOT EXISTS worldendurance_private;
  DO $move$
  DECLARE
    legacy_schema text;
    app_table text;
  BEGIN
    SELECT namespace.nspname INTO legacy_schema
      FROM pg_catalog.pg_class AS relation
      JOIN pg_catalog.pg_namespace AS namespace ON namespace.oid = relation.relnamespace
     WHERE relation.oid = pg_catalog.to_regclass('worldendurance_migrations');
    IF legacy_schema IS NOT NULL AND legacy_schema <> 'worldendurance_private' THEN
      IF pg_catalog.to_regclass('worldendurance_private.worldendurance_migrations') IS NOT NULL THEN
        RAISE EXCEPTION 'Both legacy and private race schemas contain migrations; reconcile these installations before upgrading';
      END IF;
      FOREACH app_table IN ARRAY ARRAY[${[...appTables, "worldendurance_migrations"].map(/* Quote the constant app table names for the migration array. */ name => "'" + name + "'").join(",")}]
      LOOP
        EXECUTE format('ALTER TABLE %I.%I SET SCHEMA worldendurance_private', legacy_schema, app_table);
      END LOOP;
    END IF;
  END
  $move$;
  SET LOCAL search_path TO worldendurance_private, pg_catalog, pg_temp;
`;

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
  {
    version: 2,
    sql: `
      REVOKE ALL ON SCHEMA worldendurance_private FROM PUBLIC;
      REVOKE ALL ON ALL TABLES IN SCHEMA worldendurance_private FROM PUBLIC;
      REVOKE ALL ON ALL SEQUENCES IN SCHEMA worldendurance_private FROM PUBLIC;
      DO $restrict$
      DECLARE
        api_role text;
      BEGIN
        FOR api_role IN SELECT rolname FROM pg_catalog.pg_roles
                         WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
          EXECUTE format('REVOKE ALL ON SCHEMA worldendurance_private FROM %I', api_role);
          EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA worldendurance_private FROM %I', api_role);
          EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA worldendurance_private FROM %I', api_role);
        END LOOP;
      END
      $restrict$;
    `,
  },
  {
    version: 3,
    // Keep each publisher's check time. Installing the app does not reverify any race facts.
    sql: `
      INSERT INTO worldendurance_private.race_feed (id, payload, fetched_at)
      SELECT edition ->> 'id', edition, edition ->> 'checkedAt'
        FROM json_array_elements($1::json) AS entries(edition)
      ON CONFLICT (id) DO NOTHING
    `,
    values: [JSON.stringify(launchCatalog)],
  },
];
