/* Create a disposable database for the shared API regression suite on native PostgreSQL. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";

/** Create an isolated database through a test administrator and exercise the production adapter. */
export async function createPostgresFixture() {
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

  const previous = process.env.DATABASE_URL;
  /** Release the two test pools and remove only the database this test created. */
  async function close() {
    try {
      for (const db of connections) await db.pool.end();
      await admin.query("DROP DATABASE " + name + " WITH (FORCE)");
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
      await admin.end();
    }
  }
  const connections = [];
  try {
    target.pathname = "/" + name;
    process.env.DATABASE_URL = target.href;
    // Distinct module instances model Vercel workers cold-starting against an empty database.
    const first = await import("../lib/vercel/database.js?instance=one");
    const second = await import("../lib/vercel/database.js?instance=two");
    connections.push(...await Promise.all([first.getDatabase(), second.getDatabase()]));
    const [db, peer] = connections;
    const insert = db.prepare("INSERT INTO favorite(uid,race,alerts) VALUES(?,?,1)").bind("rollback", "fixture");
    await assert.rejects(db.batch([insert, insert]), { code: "23505" });
    assert.equal(await peer.prepare("SELECT uid FROM favorite WHERE uid=?").bind("rollback").first(), null);
    return { db, close };
  } catch (error) {
    await close();
    throw error;
  }
}
