/* Create a disposable database for the shared API regression suite on native PostgreSQL. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import launchCatalog from "../lib/world/catalog.json" with { type: "json" };
import { migrations } from "../lib/vercel/schema.js";

/** Install the v1 public layout with an existing row, a sequence value and a legacy public grant. */
async function seedLegacyDatabase(client) {
  await client.query(migrations[0].sql);
  const newerEdition = { ...launchCatalog[0], status: "closed", checkedAt: "2027-01-01T00:00:00Z" };
  await client.query("INSERT INTO race_feed(id,payload,fetched_at) VALUES ($1,$2,$3)",
    [newerEdition.id, JSON.stringify(newerEdition), newerEdition.checkedAt]);
  await client.query(`
    CREATE TABLE worldendurance_migrations (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT now());
    INSERT INTO worldendurance_migrations(version) VALUES (1);
    INSERT INTO favorite VALUES ('legacy-runner', 'legacy-race', 1);
    INSERT INTO race_change(race,fields,created) VALUES ('legacy-race', '["date"]', '2026-12-10');
    GRANT SELECT ON favorite TO PUBLIC;
    DO $test$ DECLARE api_role text; BEGIN
      FOR api_role IN SELECT rolname FROM pg_catalog.pg_roles
                       WHERE rolname IN ('anon', 'authenticated', 'service_role') LOOP
        EXECUTE format('GRANT SELECT ON favorite TO %I', api_role);
      END LOOP;
    END $test$;
  `);
}

/** Verify schema migration, table privileges and qualification through the production adapter. */
async function checkPrivateDatabase(db, client, legacy) {
  const { rows } = await client.query(`
    SELECT to_regclass('public.worldendurance_migrations') AS old_ledger,
           to_regclass('worldendurance_private.favorite') IS NOT NULL AS private_favorite,
           EXISTS (
             SELECT FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) acl
              WHERE c.oid = 'worldendurance_private.favorite'::regclass
                AND (acl.grantee=0 OR acl.grantee IN (
                  SELECT oid FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
                ))
           ) AS has_api_grant
  `);
  assert.deepEqual(rows[0], { old_ledger: null, private_favorite: true, has_api_grant: false });
  const { rows: seeded } = await client.query(
    "SELECT id, payload ->> 'status' AS status, fetched_at FROM worldendurance_private.race_feed ORDER BY id");
  const byId = new Map(seeded.map(/* Index persisted editions independently of the public API's built-in catalog. */ row => [row.id, row]));
  assert.equal(byId.size, launchCatalog.length);
  for (const race of launchCatalog) {
    const merged = byId.get(race.id);
    assert.ok(merged);
    const preserved = legacy && race.id === launchCatalog[0].id;
    assert.equal(merged.fetched_at, preserved ? "2027-01-01T00:00:00Z" : race.checkedAt);
    assert.equal(merged.status, preserved ? "closed" : race.status);
  }
  if (legacy) {
    const existing = await db.prepare("SELECT alerts FROM favorite WHERE uid=?").bind("legacy-runner").first();
    assert.equal(existing.alerts, 1);
    const next = await db.prepare("INSERT INTO race_change(race,fields,created) VALUES(?,?,?) RETURNING id")
      .bind("legacy-race", "[]", "2026-12-10").first();
    assert.equal(next.id, 2);
  }
  // A public decoy catches queries that accidentally rely on a pooled connection's search_path.
  await client.query("CREATE TABLE public.favorite (public_only TEXT)");
}

/** Create an isolated database through a test administrator and exercise the production adapter. */
export async function createPostgresFixture({ legacy = false } = {}) {
  if (!process.env.PG_TEST_ADMIN_URL) {
    throw new Error("Set PG_TEST_ADMIN_URL to a PostgreSQL test connection with CREATEDB permission.");
  }
  const target = new URL(process.env.PG_TEST_ADMIN_URL);
  const name = "race_test_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({ connectionString: target.href });
  await admin.connect();
  try {
    await admin.query("CREATE DATABASE " + name);
  } catch (error) {
    await admin.end();
    throw error;
  }

  const previous = process.env.POSTGRES_URL;
  /** Release the two test pools and remove only the database this test created. */
  async function close() {
    try {
      for (const db of connections) await db.pool.end();
      await admin.query("DROP DATABASE " + name + " WITH (FORCE)");
    } finally {
      if (previous === undefined) delete process.env.POSTGRES_URL;
      else process.env.POSTGRES_URL = previous;
      await admin.end();
    }
  }
  const connections = [];
  try {
    target.pathname = "/" + name;
    process.env.POSTGRES_URL = target.href;
    const inspect = new pg.Client({ connectionString: target.href });
    await inspect.connect();
    try {
      if (legacy) await seedLegacyDatabase(inspect);
      // Distinct module instances model Vercel workers cold-starting against an empty database.
      const first = await import("../lib/vercel/database.js?instance=one");
      const second = await import("../lib/vercel/database.js?instance=two");
      connections.push(...await Promise.all([first.getDatabase(), second.getDatabase()]));
      const [db, peer] = connections;
      await checkPrivateDatabase(db, inspect, legacy);
      const insert = db.prepare("INSERT INTO favorite(uid,race,alerts) VALUES(?,?,1)").bind("rollback", "fixture");
      await assert.rejects(db.batch([insert, insert]), { code: "23505" });
      assert.equal(await peer.prepare("SELECT uid FROM favorite WHERE uid=?").bind("rollback").first(), null);
      return { db, close };
    } finally {
      await inspect.end();
    }
  } catch (error) {
    await close();
    throw error;
  }
}
