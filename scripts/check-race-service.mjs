/* Exercise the race service against SQLite or a disposable PostgreSQL database and provider fixtures. */
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const requireFromWrangler = createRequire(
  require.resolve("wrangler/package.json"),
);
const { build } = requireFromWrangler("esbuild");
const temp = mkdtempSync(join(tmpdir(), "worldendurance-check-"));
const postgresMode = process.argv.includes("--postgres");
const sqlite = postgresMode ? null : new DatabaseSync(":memory:");
class Statement {
  /** Store a test SQL statement and its bound parameters. */
  constructor(query, values = []) {
    this.query = query;
    this.values = values;
  }
  /** Create an independent statement with the supplied positional values. */
  bind(...v) {
    return new Statement(this.query, v);
  }
  /** Return the first SQLite row using the D1 calling convention. */
  async first() {
    return sqlite.prepare(this.query).get(...this.values) || null;
  }
  /** Expose SQLite rows in a D1-shaped results object. */
  async all() {
    return { results: sqlite.prepare(this.query).all(...this.values) };
  }
  /** Run the statement and expose its affected-row count. */
  async run() {
    const { changes } = sqlite.prepare(this.query).run(...this.values);
    return { meta: { changes } };
  }
}
const sqliteDB = {
  prepare: /* Construct a local statement for a service query. */ (q) => new Statement(q),
  /** Commit the full SQL batch or roll it back if any statement fails. */
  async batch(queries) {
    sqlite.exec("BEGIN");
    try {
      const result = [];
      for (const q of queries) result.push(await q.run());
      sqlite.exec("COMMIT");
      return result;
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  },
};
let postgresFixture;
try {
  if (postgresMode) {
    const { createPostgresFixture } = await import("./postgres-fixture.mjs");
    postgresFixture = await createPostgresFixture({ legacy: process.argv.includes("--legacy-schema") });
  }
  const DB = postgresFixture?.db || sqliteDB;
  if (sqlite) for (const name of readdirSync("drizzle").sort())
    sqlite.exec(readFileSync(join("drizzle", name), "utf8"));
  const out = join(temp, "service.mjs");
  await build({
    entryPoints: ["lib/world/service.js"],
    outfile: out,
    bundle: true,
    format: "esm",
    logLevel: "silent",
    platform: "node",
  });
  const { serve } = await import(pathToFileURL(out));
  const env = { DB, ADMIN_EMAIL: "owner@example.test" };
  /** Exercise an API route as a chosen test identity and assert its response status. */
  const as = async (path, options = {}) => {
    const [route, qs] = path.split("?");
    const headers = {};
    if (options.user) {
      headers["oai-authenticated-user-id"] = options.user;
      headers["oai-authenticated-user-email"] = options.user + "@example.test";
    }
    if (options.bearer) headers.Authorization = "Bearer " + options.bearer;
    if (options.body) headers["Content-Type"] = "application/json";
    const req = new Request("https://app.example/api/" + path, {
      headers,
      method: options.body ? "POST" : "GET",
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const response = await serve(req, env, route);
    const result = response.headers.get("content-type")?.includes("json")
      ? await response.json()
      : await response.text();
    assert.equal(
      response.status,
      options.status || 200,
      route + ": " + JSON.stringify(result).slice(0, 150),
    );
    return result;
  };
  /** Send a JSON mutation with an explicit test caller. */
  const post = (path, body, user = "runner", status = 200) =>
    as(path, { body, user, status });
  await post("passport", [], "runner", 400);
  await post("passport", { name: "é".repeat(900000) }, "runner", 413);
  const base = (await as("catalog")).races;
  assert.ok(base.length > 400);
  assert.equal(new Set(base.map(/* Extract edition IDs to verify catalog uniqueness. */ (r) => r.id)).size, base.length);
  assert.equal((await as("me")).signedIn, false);
  await as("admin", { user: "runner", status: 403 });
  await as("favorite", { body: { id: base[0].id, saved: true }, status: 401 });
  const active = base.find(/* Choose a future fixture for actions allowed before race day. */ (r) => r.date > "2027-01-01"),
    finished = base.find(/* Choose a finished fixture for post-race rating tests. */ (r) => r.date < "2026-12-01");
  await post("favorite", { id: active.id, saved: true, alerts: true });
  await post("favorite", { id: active.id, saved: true, alerts: true });
  assert.equal((await as("me", { user: "runner" })).favorites.length, 1);
  assert.equal((await as("me", { user: "other" })).favorites.length, 0);
  await post("passport", {
    name: "Runner",
    emailAlerts: true,
    alertFields: ["status"],
    pb5: "00:22:13",
  });
  const profile = (await as("me", { user: "runner" })).profile;
  assert.equal(profile.pb5, "00:22:13");
  assert.equal(profile.email, "runner@example.test");
  await post(
    "request",
    { kind: "review", race: active.id, rating: 5, message: "Too early" },
    "runner",
    400,
  );
  const review = await post(
    "request",
    { kind: "review", race: finished.id, rating: 5, message: "Great course" },
    "runner",
    201,
  );
  assert.deepEqual(await as("community?id=" + finished.id), []);
  await post("moderate", { id: review.id, approve: true }, "owner");
  assert.equal((await as("community?id=" + finished.id))[0].rating, 5);
  await post(
    "request",
    { kind: "review", race: finished.id, rating: 4, message: "Duplicate" },
    "runner",
    409,
  );
  const evidence = {
    kind: "verification",
    organization: "Track Club",
    evidence: "https://example.org",
    message: "Organization evidence",
    attachment: { type: "application/pdf", data: "JVBERg==" },
  };
  const verified = await post("request", evidence, "runner", 201);
  await as("evidence?id=" + verified.id, { user: "other", status: 404 });
  assert.equal(
    await as("evidence?id=" + verified.id, { user: "runner" }),
    "%PDF",
  );
  const claim = await post(
    "request",
    { ...evidence, attachment: null, kind: "claim", race: active.id },
    "runner",
    201,
  );
  await post("moderate", { id: claim.id, approve: true }, "owner", 409);
  await post("moderate", { id: verified.id, approve: true }, "owner");
  await post("moderate", { id: claim.id, approve: true }, "owner");
  await post("moderate", { id: claim.id, approve: true }, "owner", 409);
  assert.equal((await as("insights", { user: "runner" }))[0].id, active.id);
  const e = {
    id: "qaseed",
    title: "QA fixture classic",
    country: "US",
    city: "Concord",
    date: "2027-02-27",
    sport: "Road",
    status: "open",
    url: "https://example.org/fixture",
    exportable: true,
  };
  await post("import", { events: [e], allowExports: true }, "owner");
  await post("favorite", { id: "we-qaseed", saved: true, alerts: true });
  await post(
    "import",
    { events: [{ ...e, status: "closed" }], allowExports: true },
    "owner",
  );
  const catalog = (await as("catalog")).races;
  assert.equal(catalog.length, base.length + 1);
  assert.equal(catalog.find(/* Locate the edition inserted twice during the import test. */ (r) => r.id === "we-qaseed").status, "closed");
  assert.ok(
    (await as("me", { user: "runner" })).notifications.some(/* Check that the registration change generated an inbox notification. */ (n) =>
      n.fields.includes("status"),
    ),
  );
  const bad = await post(
    "request",
    { kind: "edit", race: active.id, event: active },
    "other",
    403,
  );
  await post("request", { kind: "submit", race: active.id, event: e }, "runner", 400);
  const submission = await post(
    "request",
    { kind: "submit", event: { ...e, id: "new" }, shareRights: false },
    "runner",
    201,
  );
  await post("moderate", { id: submission.id, approve: true }, "owner");
  assert.ok(
    (await as("catalog")).races.some(/* Locate the published edition created by moderation. */ (r) => r.id === "org-" + submission.id),
  );
  await as("partner/v1/events", { status: 401 });
  const prod = (
    await post(
      "key",
      { label: "QA partner", tier: "production", export: true },
      "owner",
    )
  ).key;
  assert.equal(
    (await as("partner/v1/events?country=US", { bearer: prod })).data.length,
    1,
  );
  assert.match(
    await as("partner/v1/events/export?format=csv", { bearer: prod }),
    /QA fixture classic/,
  );
  const sandbox = (
    await post("key", { label: "Sample", tier: "sandbox" }, "owner")
  ).key;
  const samples = await as("partner/v1/events", { bearer: sandbox });
  assert.ok(samples.data.length > 0 && samples.data.every(/* Verify that a sandbox token returns only labeled sample records. */ (r) => r.sandbox));
  await as("partner/v1/events/export", { bearer: sandbox, status: 403 });
  const keyRecord = (await as("admin", { user: "owner" })).keys.find(
    /** Find the test credential’s hash for the revocation check. */
    (x) => x.label === "QA partner",
  );
  await post("revoke", { hash: keyRecord.hash }, "owner");
  await as("partner/v1/events", { bearer: prod, status: 401 });
  await post("sync", {}, "owner", 503);
  await post("refresh", { id: "rsu-129258" }, "runner", 503);
  const nativeFetch = globalThis.fetch;
  const fixture = base.find(/* Select an edition with a configured official-page reader. */ (r) => r.id === "run-run-rudolph-2026-12-19");
  try {
    env.RSU_API_REG = "fixture";
    env.RSU_API_REG_SECRET = "fixture";
    const runId = "rsu-129258";
    const runSource = base.find(/** Find the seeded RunSignup example. */ (item) => item.id === runId);
    const providerRace = { race_id: "129258", is_registration_open: "F", next_date: runSource.date };
    globalThis.fetch = /** Return registration details from a simulated RunSignup lookup. */ async (_url, options) => {
      assert.equal(options.redirect, "manual");
      return Response.json({ race: providerRace });
    };
    const runChecked = await post("refresh", { id: runId });
    assert.equal(runChecked.status, "closed");
    const updatedCatalog = (await as("catalog")).races;
    assert.equal(updatedCatalog.length, catalog.length + 1);
    const updatedRun = updatedCatalog.find(/** Verify the stored result in an independent read. */ (item) => item.id === runId);
    assert.equal(updatedRun.status, "closed");
    assert.equal(updatedRun.registrationCheckedAt, runChecked.checkedAt);
    delete providerRace.is_registration_open;
    assert.equal((await post("refresh", { id: runId })).registrationCheckedAt, runChecked.checkedAt);
    providerRace.next_date = "2032-03-01";
    await post("refresh", { id: runId }, "runner", 409);
    globalThis.fetch = /* Simulate an explicit sold-out signal from the official page. */ async () =>
      new Response(
        '<script type="application/ld+json">' +
          JSON.stringify({
            "@type": "SportsEvent",
            name: fixture.title,
            startDate: fixture.date + "T08:00:00-05:00",
            offers: { availability: "https://schema.org/SoldOut" },
          }) +
          "</script>",
      );
    const checked = await post("refresh", { id: fixture.id });
    assert.equal(checked.status, "closed");
    assert.equal(checked.time, "8:00 AM");
    const persisted = (await as("catalog")).races.find(
      /** Look up the refreshed edition after a new database read. */
      (r) => r.id === fixture.id,
    );
    assert.equal(persisted.checkedAt, checked.checkedAt);
    assert.equal(persisted.status, "closed");
    const dateOnly = base.find(
      /** Choose another supported edition whose organizer has not confirmed registration. */
      (r) => r.id === "charlotte-10-miler-4-mile-run-2027-02-20",
    );
    globalThis.fetch = /** Return a dated event without registration or ticket offer data. */ async () =>
      new Response('<script type="application/ld+json">' + JSON.stringify({
        "@type": "SportsEvent", name: dateOnly.title, startDate: dateOnly.date,
      }) + "</script>");
    const dated = await post("refresh", { id: dateOnly.id });
    assert.equal(dated.status, "unknown");
    assert.equal(dated.registrationCheckedAt, dateOnly.registrationCheckedAt || dateOnly.checkedAt);
    assert.equal(
      (await as("catalog")).races.filter(/* Count records sharing the refreshed ID to detect duplicates. */ (r) => r.id === fixture.id).length,
      1,
    );
    let organizerCalls = 0;
    globalThis.fetch = /** Return a moved event page belonging to a different organizer. */ async (_url, init) => {
      organizerCalls++;
      assert.equal(init.redirect, "manual");
      return Response.redirect("https://example.org/event");
    };
    await post("refresh", { id: "umstead-100-2027-04-03" }, "runner", 502);
    assert.equal(organizerCalls, 1);
  } finally {
    globalThis.fetch = nativeFetch;
  }
  console.log(
    "Passed: catalog identity, sign-in boundaries, private saves, passport, review timing/moderation, protected evidence, verified claims, organizer insights, idempotent import, alert delivery to inbox, submissions, partner scopes/exports/revocation and source refresh without duplicates.",
  );
} finally {
  sqlite?.close();
  await postgresFixture?.close();
  rmSync(temp, { recursive: true, force: true });
}
