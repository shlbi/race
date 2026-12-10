/* Bind the shared race service to persistent PostgreSQL in the Vercel Node.js runtime. */
import pg from "pg";
import { appTables, migrations, selectPrivateSchema } from "./schema.js";

// Match only table positions in the service's fixed SQL. A transaction pooler may use a
// different backend for every query, so runtime statements qualify each table explicitly.
const sqlTokens = new RegExp(
  "'(?:[^']|'')*'|\\?|\\b(FROM|JOIN|INTO|UPDATE)\\s+(" + appTables.join("|") + ")\\b",
  "gi",
);

let database;
let pool;

const resultTypes = {
  /** Preserve the service's JSON-text contract and expose safe aggregate counts as numbers. */
  getTypeParser(oid, format) {
    if (format !== "binary" && oid === pg.types.builtins.JSON) return String;
    if (format !== "binary" && oid === pg.types.builtins.INT8) return parseCount;
    return pg.types.getTypeParser(oid, format);
  },
};

/** Preserve full precision for a database ID or count beyond JavaScript's safe integer range. */
function parseCount(value) {
  const count = Number(value);
  return Number.isSafeInteger(count) ? count : value;
}

/** Run a single operation or batch on the same connection, always releasing it on failure. */
async function transaction(pool, operation, isolation = "") {
  const client = await pool.connect();
  let broken = false;
  try {
    await client.query("BEGIN" + isolation);
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      broken = true;
    }
    throw error;
  } finally {
    client.release(broken);
  }
}

/** Check and apply only missing migrations, serializing concurrent cold starts across instances. */
async function initialize(pool) {
  await transaction(pool, /** Apply pending versions while this transaction holds the application lock. */ async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(128556071, 1)");
    await client.query(selectPrivateSchema);
    await client.query("CREATE TABLE IF NOT EXISTS worldendurance_migrations (version INTEGER PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    const { rows } = await client.query("SELECT version FROM worldendurance_migrations");
    const applied = new Set(rows.map(/* Index versions already installed in this database. */ row => row.version));
    for (const migration of migrations) {
      if (applied.has(migration.version)) continue;
      await client.query(migration.sql, migration.values);
      await client.query("INSERT INTO worldendurance_migrations(version) VALUES ($1)", [migration.version]);
    }
  });
  return new RaceDatabase(pool);
}

class Statement {
  /** Capture a parameterized SQL statement independently of its execution connection. */
  constructor(pool, query, values = []) {
    this.pool = pool;
    this.query = query;
    this.values = values;
  }
  /** Return a new bound statement so reusing a template never mutates another request. */
  bind(...values) {
    return new Statement(this.pool, this.query, values);
  }
  /** Return the first matching row or null, including for writes using RETURNING. */
  async first() {
    const { rows } = await this.pool.query(this.query, this.values);
    return rows[0] ?? null;
  }
  /** Return every result row in the structure expected by the shared service. */
  async all() {
    const { rows } = await this.pool.query(this.query, this.values);
    return { results: rows };
  }
  /** Execute the write on its assigned connection and report the actual affected row count. */
  async run(connection = this.pool) {
    const { rowCount } = await connection.query(this.query, this.values);
    return { meta: { changes: rowCount } };
  }
}

class RaceDatabase {
  /** Share a bounded PostgreSQL connection pool across this function instance's requests. */
  constructor(pool) {
    this.pool = pool;
  }
  /** Bind values positionally and resolve app tables without connection-level search path settings. */
  prepare(sql) {
    let index = 0;
    const query = sql.replace(sqlTokens, /* Keep quoted literals and qualify references to app tables. */ (token, clause, table) => {
      if (clause) return clause + " worldendurance_private." + table;
      if (token === "?") return "$" + (++index);
      return token;
    });
    return new Statement(this.pool, query);
  }
  /** Run a batch in serializable isolation and replay it if a concurrent transaction won. */
  async batch(statements) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await transaction(this.pool, /** Execute the batch in order on one connection. */ async (client) => {
          const results = [];
          for (const statement of statements) results.push(await statement.run(client));
          return results;
        }, " ISOLATION LEVEL SERIALIZABLE");
      } catch (error) {
        if (attempt >= 3 || !["40001", "40P01"].includes(error.code)) throw error;
      }
    }
  }
}

/** Lazily initialize the database once per warm instance and allow retry after initialization failures. */
export async function getDatabase() {
  const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Configure POSTGRES_URL or DATABASE_URL for the race database.");
  if (!pool) {
    pool = new pg.Pool({
      connectionString,
      max: 4,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: true,
      types: resultTypes,
    });
    pool.on("error", /** An idle connection was removed from the pool; omit any credential details. */ () => {
      console.error("Race database idle connection closed unexpectedly.");
    });
  }
  database ??= initialize(pool).catch(/** Retry migrations on the next request after a transient failure. */ error => {
    database = undefined;
    throw error;
  });
  return database;
}
