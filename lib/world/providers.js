/* Translate upstream RunSignup and WorldEndurance responses into catalog updates. */
import { all, changes, clean, now, record, reject, races, getRace } from "./db";
import seed from "./catalog.json";
const UPSERT =
  "INSERT INTO race_feed(id,payload,fetched_at) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,fetched_at=excluded.fetched_at";
/** Upsert source records in batches and log changes to existing race editions. */
export async function ingest(db, records, label) {
  const old = new Map((await races(db)).map(/* Index the previous catalog state for change detection. */ (r) => [r.id, r]));
  let count = 0,
    changed = 0;
  for (let start = 0; start < records.length; start += 25) {
    const ops = [];
    for (const r of records.slice(start, start + 25)) {
      const prev = old.get(r.id),
        fields = changes(prev, r);
      ops.push(db.prepare(UPSERT).bind(r.id, JSON.stringify(r), now()));
      if (prev && fields.length)
        ops.push(
          db
            .prepare(
              "INSERT INTO race_change(race,fields,created) VALUES(?,?,?)",
            )
            .bind(r.id, JSON.stringify(fields), now()),
        );
      if (!prev || fields.length) changed++;
      old.set(r.id, r);
      count++;
    }
    if (ops.length) await db.batch(ops);
  }
  await db
    .prepare(
      "INSERT INTO sync_run(source,received,changed,created) VALUES(?,?,?,?)",
    )
    .bind(label, count, changed, now())
    .run();
  return { received: count, changed };
}
/** Request registration availability for a known RunSignup ID with a provider lease. */
export async function refreshRun(db, env, id) {
  if (!env.RSU_API_REG || !env.RSU_API_REG_SECRET)
    reject(
      503,
      "RunSignup caller credentials are required. The official race page is available.",
      "runsignup",
    );
  const race = await getRace(db, id);
  const code = String(race.rsuId || (/^rsu-\d+$/.test(id) ? id.slice(4) : ""));
  if (!/^\d+$/.test(code))
    reject(400, "This listing is maintained by its organizer.");
  const lease = crypto.randomUUID();
  const start = Date.now();
  const got = await db
    .prepare(
      "INSERT INTO provider_lease(id,owner,expires) VALUES('runsignup',?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,expires=excluded.expires WHERE provider_lease.expires<?",
    )
    .bind(lease, start + 20000, start)
    .run();
  if (!got.meta.changes)
    reject(429, "A source check is running. Try again shortly.");
  try {
    const url = new URL("https://api.runsignup.com/rest/race/" + code);
    url.search = new URLSearchParams({
      format: "json",
      events: "T",
      rsu_api_reg: env.RSU_API_REG,
    }).toString();
    let d;
    try {
      const res = await fetch(url, {
        headers: { "X-RSU-API-REG-SECRET": env.RSU_API_REG_SECRET },
        redirect: "manual",
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) d = (await res.json()).race;
    } catch {
      reject(502, "RunSignup could not verify this race.");
    }
    if (!d || String(d.race_id) !== code)
      reject(502, "The provider returned an unexpected race.");
    // RunSignup reuses race IDs across editions and accepts ISO or US-formatted next dates.
    if (d.next_date) {
      const providerDate = String(d.next_date).replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$1-$2");
      if (providerDate !== race.date)
        reject(409, "RunSignup currently lists a different edition date.");
    }
    const previous = await db.prepare("SELECT payload FROM race_feed WHERE id=?").bind(id).first();
    const baseline = previous ? JSON.parse(previous.payload) : seed.find(
      /** Read the published source record without incorporating later reviewer overrides. */
      (row) => row.id === id,
    );
    if (!baseline) reject(404, "Race source unavailable.");
    const status =
      d.is_registration_open === "T"
        ? "open"
        : d.is_registration_open === "F"
          ? "closed"
          : null;
    const checkedAt = now();
    const next = {
      ...baseline,
      status: status ?? baseline.status ?? "unknown",
      checkedAt,
      registrationCheckedAt: status ? checkedAt : baseline.registrationCheckedAt || baseline.checkedAt,
    };
    await ingest(db, [next], "RunSignup");
    return getRace(db, id);
  } finally {
    await db
      .prepare("DELETE FROM provider_lease WHERE id=? AND owner=?")
      .bind("runsignup", lease)
      .run();
  }
}
/** Import one authorized WorldEndurance partner page while retaining upstream IDs. */
export async function syncPartner(db, env, page) {
  if (!env.WORLDENDURANCE_PARTNER_KEY)
    reject(
      503,
      "Request a WorldEndurance partner key or use the approved catalog import.",
      "world",
    );
  const url = new URL("https://worldendurance.ai/api/partner/v1/events");
  url.search = new URLSearchParams({
    page: String(page),
    per_page: "100",
  }).toString();
  const result = await fetch(url, {
    headers: {
      Authorization: "Bearer " + env.WORLDENDURANCE_PARTNER_KEY,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(14000),
    redirect: "manual",
  });
  if (!result.ok)
    reject(
      502,
      "The source returned HTTP " +
        result.status +
        ". Check the key and its scope.",
    );
  const body = await result.json();
  const list = Array.isArray(body)
    ? body
    : body.data?.events ||
      body.events ||
      body.data?.items ||
      body.items ||
      body.data;
  if (!Array.isArray(list))
    reject(
      502,
      "Unrecognized partner response. Verify the issued API contract.",
    );
  const out = [];
  for (const x of list) {
    if (x.id == null)
      reject(502, "The source returned a record without an ID.");
    const place = x.location || {};
    const kind = String(x.event_type || x.sport || "").toLowerCase();
    const sport = kind.includes("tri")
      ? "Triathlon"
      : kind.includes("cycl")
        ? "Cycling"
        : kind.includes("ultra")
          ? "Ultra"
          : kind.includes("trail")
            ? "Trail"
            : /run|marathon|road/.test(kind)
              ? "Road"
              : "Other";
    out.push(
      record(
        {
          ...x,
          title: x.title_en || x.name_en || x.title || x.name,
          titleZh: x.title_zh || x.name_zh,
          date: x.start_date || x.date,
          endDate: x.end_date,
          city: x.city || place.city,
          country: x.country_code || place.country_code || x.country,
          sport,
          status: x.registration_status,
          url:
            x.official_url ||
            x.website_url ||
            x.registration_url ||
            x.source_url ||
            "https://worldendurance.ai/en/events/" + encodeURIComponent(x.id),
          sourceId: String(x.id),
          lat: x.latitude ?? place.lat,
          lon: x.longitude ?? place.lng,
          exportable: false,
        },
        "WorldEndurance partner feed",
        "we-" + String(x.id),
      ),
    );
  }
  return {
    ...(await ingest(db, out, "WorldEndurance partner feed")),
    page,
    hasMore: body.meta?.last_page
      ? page < body.meta.last_page
      : out.length >= 100,
  };
}
