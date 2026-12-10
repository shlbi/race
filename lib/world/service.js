/* Dispatch race, athlete, organizer, moderation and partner API requests. */
import {
  clean,
  now,
  all,
  needUser,
  needAdmin,
  getRace,
  races,
  privateState,
  record,
  changes,
  csv,
  digest,
  reject,
  uidFrom,
  isAdmin,
} from "./db";
import { today, filtered, safeLink } from "./model";
import { ingest, refreshRun, syncPartner } from "./providers";
import { verifiedSourceBatch } from "./signed-source";
import { deliverDigests } from "./mail";
import { enrichment } from "./enrichment";
import { sandboxRows } from "./sandbox";
import { contract } from "./openapi";
import { canCheck, checkOfficial } from "./official";
/** Return an uncached JSON response with optional API headers. */
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const pending = "pending",
  kinds = [
    "verification",
    "claim",
    "submit",
    "edit",
    "review",
    "report",
    "partner",
    "copyright",
    "contact",
  ];
/** Parse a bounded JSON request body or return a readable client error. */
async function input(req) {
  const byteLimit = 1800000;
  const tooLarge = "This file is too large. Import up to 250 events per batch.";
  if (Number(req.headers.get("content-length")) > byteLimit) reject(413, tooLarge);
  const reader = req.body?.getReader();
  if (!reader) reject(400, "Use a JSON object.");
  const decoder = new TextDecoder();
  let text = "", size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > byteLimit) {
        await reader.cancel();
        reject(413, tooLarge);
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  let body;
  try {
    body = JSON.parse(text + decoder.decode());
  } catch {
    reject(400, "Use valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    reject(400, "Use a JSON object.");
  return body;
}
/** Validate a stable source identifier before a catalog import. */
const byId = (s) => /^[\w.:-]{1,120}$/.test(s);
/** Validate a submission and queue its fields and optional private evidence for review. */
async function submit(db, uid, b) {
  if (!kinds.includes(b.kind)) reject(400, "Choose a request type.");
  const kind = b.kind,
    id = crypto.randomUUID();
  if (kind === "submit" && b.race)
    reject(400, "Submit a new race without an existing race ID. Use an approved claim to edit an edition.");
  const target = b.race ? await getRace(db, clean(b.race, 120)) : null;
  if (["claim", "edit", "review", "report"].includes(kind) && !target)
    reject(400, "Choose a race.");
  const data = {
    name: clean(b.name, 140),
    organization: clean(b.organization, 180),
    email: clean(b.email, 254),
    message: clean(b.message, 3000),
    evidence: safeLink(b.evidence),
    rating: Number(b.rating) || 0,
  };
  if (kind === "review") {
    if (!data.message && !data.rating)
      reject(400, "Write a comment or select a rating.");
    if (
      data.rating &&
      ((target.endDate || target.date) >= today() ||
        !Number.isInteger(data.rating) ||
        data.rating < 1 ||
        data.rating > 5)
    )
      reject(400, "Rate finished races from one to five stars.");
    if (data.rating) {
      const existing = await db
        .prepare(
          "SELECT id FROM request WHERE uid=? AND race=? AND kind='review' AND state!='rejected' AND CAST(payload ->> 'rating' AS REAL)>0",
        )
        .bind(uid, target.id)
        .first();
      if (existing) reject(409, "You already rated this race.");
    }
  } else if (kind === "submit" || kind === "edit") {
    if (kind === "edit") {
      const owned = await db
        .prepare(
          "SELECT id FROM request WHERE uid=? AND race=? AND kind='claim' AND state='approved'",
        )
        .bind(uid, target.id)
        .first();
      if (!owned) reject(403, "An approved race claim is required.");
    }
    data.event = record(
      b.event || {},
      "Organizer submission",
      target?.id || "org-" + id,
    );
    data.event.exportable = b.shareRights === true;
  } else if (kind === "claim" || kind === "verification") {
    if (
      !data.organization ||
      (!data.evidence && !b.attachment) ||
      !data.message
    )
      reject(
        400,
        "Include the organization, evidence link and supporting details.",
      );
  } else if (!data.message) reject(400, "Add details for the review team.");
  const file = b.attachment;
  if (
    file &&
    (!["claim", "verification"].includes(kind) ||
      !["application/pdf", "image/png", "image/jpeg"].includes(file.type) ||
      typeof file.data !== "string" ||
      !file.data.length ||
      file.data.length > 870000 ||
      file.data.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(file.data))
  )
    reject(400, "Invalid evidence file.");
  if (file) data.file = true;
  const ops = [
    db
      .prepare(
        "INSERT INTO request(id,uid,kind,race,payload,state,created) VALUES(?,?,?,?,?,?,?)",
      )
      .bind(
        id,
        uid,
        kind,
        target?.id || null,
        JSON.stringify(data),
        pending,
        now(),
      ),
  ];
  if (file)
    ops.push(
      db
        .prepare("INSERT INTO evidence(request_id,mime,content) VALUES(?,?,?)")
        .bind(id, file.type, file.data),
    );
  await db.batch(ops);
  return { id, state: pending };
}
/** Apply an authorized moderation decision and update the race or claim atomically. */
async function moderate(db, uid, b) {
  const row = await db
    .prepare("SELECT * FROM request WHERE id=?")
    .bind(clean(b.id))
    .first();
  if (!row || row.state !== pending)
    reject(409, "This request is already processed or unavailable.");
  const state = b.approve ? "approved" : "rejected",
    data = JSON.parse(row.payload),
    at = now(),
    ops = [];
  if (
    b.approve &&
    ["claim", "submit", "edit", "enrichment"].includes(row.kind)
  ) {
    if (row.kind === "claim") {
      const verified = await db
        .prepare(
          "SELECT id FROM request WHERE uid=? AND kind='verification' AND state='approved' AND lower(payload ->> 'organization')=lower(?)",
        )
        .bind(row.uid, data.organization)
        .first();
      if (!verified)
        reject(409, "Approve this organization’s verification first.");
      const existing = await db
        .prepare(
          "SELECT id FROM request WHERE race=? AND kind='claim' AND state='approved' AND uid!=?",
        )
        .bind(row.race, row.uid)
        .first();
      if (existing) reject(409, "The race already has a verified owner.");
    }
    if (row.kind === "submit" && (row.race || data.event.id !== "org-" + row.id))
      reject(409, "This submission targets an existing edition. Reject it and request an ownership claim.");
    const raceId = row.race || data.event.id;
    const prev = row.kind === "submit" ? null : await getRace(db, raceId);
    if (row.kind === "submit") {
      ops.push(
        db
          .prepare(
            "INSERT INTO race_feed(id,payload,fetched_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM request WHERE id=? AND state='pending') ON CONFLICT DO NOTHING",
          )
          .bind(raceId, JSON.stringify(data.event), at, row.id),
      );
    } else {
      const old = await db
        .prepare("SELECT payload FROM race_override WHERE id=?")
        .bind(raceId)
        .first();
      const patch =
        row.kind === "claim"
          ? { claimed: true, verified: true, host: data.organization }
          : row.kind === "enrichment"
            ? {
                titleZh: data.titleZh,
                descriptionZh: data.descriptionZh,
                enriched: true,
              }
            : data.event;
      const next = { ...(old ? JSON.parse(old.payload) : {}), ...patch };
      ops.push(
        db
          .prepare(
            "INSERT INTO race_override(id,payload) SELECT ?,? WHERE EXISTS(SELECT 1 FROM request WHERE id=? AND state='pending') ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
          )
          .bind(raceId, JSON.stringify(next), row.id),
      );
      const fields = changes(prev, { ...prev, ...patch });
      if (fields.length)
        ops.push(
          db
            .prepare(
              "INSERT INTO race_change(race,fields,created) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM request WHERE id=? AND state='pending')",
            )
            .bind(raceId, JSON.stringify(fields), at, row.id),
        );
    }
  }
  ops.push(
    db
      .prepare(
        "UPDATE request SET state=?,reviewed=?,reviewer=? WHERE id=? AND state='pending'",
      )
      .bind(state, at, uid, row.id),
  );
  const result = await db.batch(ops);
  if (!result.at(-1).meta.changes)
    reject(409, "This request was processed by another reviewer.");
  return { state };
}
/** Authenticate a partner key, enforce its quota and return records within its scope. */
async function partner(req, env, path, url) {
  const db = env.DB;
  if (path === "partner/v1/openapi.json") return json(contract);
  const raw = (req.headers.get("Authorization") || "").match(
    /^Bearer (.{12,180})$/,
  )?.[1];
  if (!raw) reject(401, "A partner bearer key is required.");
  const hash = await digest(raw);
  const key = await db
    .prepare("SELECT * FROM partner_key WHERE hash=? AND active=1")
    .bind(hash)
    .first();
  if (!key) reject(401, "Invalid or revoked partner key.");
  const exportMode = path === "partner/v1/events/export";
  if (exportMode && !key.scope.includes("dataset.export"))
    reject(403, "Key does not allow exports.");
  const day = today(),
    limit = key.tier === "sandbox" ? 100 : 1000;
  const used = await db
    .prepare(
      "INSERT INTO partner_usage(hash,day,calls) VALUES(?,?,1) ON CONFLICT(hash,day) DO UPDATE SET calls=partner_usage.calls+1 WHERE partner_usage.calls<? RETURNING calls",
    )
    .bind(hash, day, limit)
    .first();
  if (!used) reject(429, "Daily request quota reached.");
  const requestId = crypto.randomUUID();
  await db
    .prepare("INSERT INTO api_log(id,hash,path,created) VALUES(?,?,?,?)")
    .bind(requestId, hash, path, now())
    .run();
  const headers = {
    "X-Request-Id": requestId,
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(limit - used.calls),
  };
  const p = url.searchParams;
  let rows = filtered(
    key.tier === "sandbox"
      ? sandboxRows
      : (await races(db)).filter(/* Keep production records with explicit distribution authorization. */ (r) => r.exportable),
    {
      q: p.get("keyword") || p.get("q"),
      country: p.get("country"),
      sport: p.get("event_type") || p.get("sport"),
      from: p.get("start_date"),
      to: p.get("end_date"),
      status: p.get("registration_status"),
    },
  );
  if (key.tier === "sandbox") rows = rows.slice(0, 25);
  const updated = p.get("updated_since");
  if (updated) rows = rows.filter(/* Retain editions checked since the requested timestamp. */ (r) => r.checkedAt && r.checkedAt >= updated);
  for (const [k, v, fn] of [
    ["min_lat", "lat", /* Apply the inclusive minimum latitude. */ (a, b) => a >= b],
    ["max_lat", "lat", /* Apply the inclusive maximum latitude. */ (a, b) => a <= b],
    ["min_lng", "lon", /* Apply the inclusive minimum longitude. */ (a, b) => a >= b],
    ["max_lng", "lon", /* Apply the inclusive maximum longitude. */ (a, b) => a <= b],
  ])
    if (p.has(k))
      rows = rows.filter(
        /** Require a known coordinate that satisfies the requested geographic bound. */
        (r) => Number.isFinite(r[v]) && fn(r[v], Number(p.get(k))),
      );
  if (exportMode) {
    rows = rows.slice(0, 5000);
    if (p.get("format") === "csv")
      return new Response(csv(rows), {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="races.csv"',
        },
      });
    return json({ data: rows }, 200, headers);
  }
  if (path !== "partner/v1/events") {
    const r = rows.find(
      /** Find a requested edition within the caller's authorized result set. */
      (x) => x.id === path.slice("partner/v1/events/".length),
    );
    if (!r) reject(404, "Race unavailable in this scope.");
    return json({ data: r }, 200, headers);
  }
  const page = Math.max(1, Number(p.get("page")) || 1),
    per = Math.min(100, Math.max(1, Number(p.get("per_page")) || 25));
  return json(
    {
      data: rows.slice((page - 1) * per, page * per),
      meta: {
        page,
        total: rows.length,
        last_page: Math.ceil(rows.length / per),
      },
    },
    200,
    headers,
  );
}
/** Dispatch catalog, runner, organizer and administration requests and translate service errors. */
export async function serve(req, env, path) {
  try {
    const url = new URL(req.url),
      db = env.DB;
    if (req.method === "GET" && path.startsWith("partner/v1/"))
      return await partner(req, env, path, url);
    if (req.method === "GET") {
      if (path === "evidence") {
        const uid = needUser(req);
        const row = await db
          .prepare(
            "SELECT e.content,e.mime,r.uid FROM evidence e JOIN request r ON r.id=e.request_id WHERE e.request_id=?",
          )
          .bind(url.searchParams.get("id") || "")
          .first();
        if (!row || (row.uid !== uid && !isAdmin(req, env)))
          reject(404, "Attachment unavailable.");
        return new Response(
          Uint8Array.from(atob(row.content), /* Decode an attachment byte from its stored base64 representation. */ (c) => c.charCodeAt(0)),
          {
            headers: {
              "Content-Type": "application/octet-stream",
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": "no-store",
              "Content-Disposition":
                'attachment; filename="evidence.' +
                {
                  "application/pdf": "pdf",
                  "image/png": "png",
                  "image/jpeg": "jpg",
                }[row.mime] +
                '"',
            },
          },
        );
      }
      if (path === "insights") {
        const uid = needUser(req);
        const owned = await all(
          db
            .prepare(
              "SELECT DISTINCT race FROM request WHERE kind='claim' AND uid=? AND state='approved'",
            )
            .bind(uid),
        );
        const stats = [];
        for (const o of owned) {
          const r = await getRace(db, o.race);
          const totals = await db
            .prepare(
              "SELECT coalesce(SUM(views),0) views,coalesce(SUM(entries),0) entries FROM engagement WHERE race=?",
            )
            .bind(o.race)
            .first();
          const saves = await db
            .prepare("SELECT COUNT(*) n FROM favorite WHERE race=?")
            .bind(o.race)
            .first();
          stats.push({ id: r.id, title: r.title, saves: saves.n, ...totals });
        }
        return json(stats);
      }
      if (path === "catalog") return json({ races: await races(db) });
      if (path === "me") return json(await privateState(db, req, env));
      if (path === "community") {
        const rows = await all(
          db
            .prepare(
              "SELECT payload,created FROM request WHERE kind='review' AND state='approved' AND race=? ORDER BY created DESC LIMIT 100",
            )
            .bind(url.searchParams.get("id") || ""),
        );
        return json(
          rows.map(/* Expose the approved review fields used by the public comment list. */ (x) => {
            const d = JSON.parse(x.payload);
            return {
              rating: d.rating,
              message: d.message,
              name: d.name || "Runner",
              created: x.created,
            };
          }),
        );
      }
      if (path === "admin") {
        needAdmin(req, env);
        return json({
          requests: (
            await all(
              db.prepare(
                "SELECT id,kind,race,payload,state,created FROM request ORDER BY created DESC LIMIT 150",
              ),
            )
          ).map(/* Decode each request for presentation in the administrator’s review desk. */ (r) => ({ ...r, payload: JSON.parse(r.payload) })),
          keys: await all(
            db.prepare(
              "SELECT hash,label,scope,tier,active,created FROM partner_key ORDER BY created DESC",
            ),
          ),
          runs: await all(
            db.prepare("SELECT * FROM sync_run ORDER BY id DESC LIMIT 20"),
          ),
          usage: await all(
            db.prepare(
              "SELECT k.label,l.path,l.created FROM api_log l JOIN partner_key k ON k.hash=l.hash ORDER BY l.created DESC LIMIT 30",
            ),
          ),
          connections: {
            runsignup: !!(env.RSU_API_REG && env.RSU_API_REG_SECRET),
            world: !!env.WORLDENDURANCE_PARTNER_KEY,
            ai: !!env.OPENAI_API_KEY,
            mail: !!(env.RESEND_API_KEY && env.ALERT_FROM),
          },
        });
      }
      reject(404, "Unknown endpoint.");
    }
    if (req.method !== "POST") reject(405, "Method not allowed.");
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin)
      reject(403, "Cross-origin write rejected.");
    if (!req.headers.get("content-type")?.includes("application/json"))
      reject(415, "Use JSON.");
    const b = await input(req);
    if (path === "verified-source-checks")
      return json(await verifiedSourceBatch(db, env, req, b));
    if (path === "source-checks") {
      const stamp = Date.now();
      const lease = await db
        .prepare(
          "INSERT INTO sync_gate(channel,stamp) VALUES('official-batch-v2',?) ON CONFLICT(channel) DO UPDATE SET stamp=excluded.stamp WHERE sync_gate.stamp<?",
        )
        .bind(stamp, stamp - 4 * 3600000)
        .run();
      if (!lease.meta.changes) return json({ recentlyChecked: true });
      const items = (await races(db)).filter(
        /** Select supported official editions that have yet to finish. */
        (r) => canCheck(r.id) && (r.endDate || r.date) >= today(),
      );
      const results = [];
      for (const r of items) {
        try {
          const next = await checkOfficial(db, r.id);
          results.push({ id: r.id, checkedAt: next.checkedAt });
        } catch (error) {
          const reason = String(error.message || error.name).slice(0, 180);
          console.warn("Organizer refresh", r.id, reason);
          results.push({ id: r.id, error: reason });
        }
      }
      if (results.length && results.every(/* Detect a batch with no successful checks so it may be retried. */ (r) => r.error))
        await db
          .prepare(
            "DELETE FROM sync_gate WHERE channel='official-batch-v2' AND stamp=?",
          )
          .bind(stamp)
          .run();
      return json({ results, mail: await deliverDigests(db, env, url.origin) });
    }
    const uid = needUser(req);
    if (path === "engagement") {
      const r = await getRace(db, clean(b.id));
      const entry = b.kind === "entry" ? 1 : 0;
      await db
        .prepare(
          "INSERT INTO engagement(race,day,views,entries) VALUES(?,?,?,?) ON CONFLICT(race,day) DO UPDATE SET views=engagement.views+excluded.views,entries=engagement.entries+excluded.entries",
        )
        .bind(r.id, today(), 1 - entry, entry)
        .run();
      return json({ ok: true });
    }
    if (path === "favorite") {
      const r = await getRace(db, clean(b.id));
      if (!b.saved)
        await db
          .prepare("DELETE FROM favorite WHERE uid=? AND race=?")
          .bind(uid, r.id)
          .run();
      else
        await db
          .prepare(
            "INSERT INTO favorite(uid,race,alerts) VALUES(?,?,?) ON CONFLICT(uid,race) DO UPDATE SET alerts=excluded.alerts",
          )
          .bind(uid, r.id, b.alerts ? 1 : 0)
          .run();
      return json({ ok: true });
    }
    if (path === "passport") {
      const obj = {
        emailAlerts: !!b.emailAlerts,
        email: b.emailAlerts
          ? clean(req.headers.get("oai-authenticated-user-email"), 254)
          : "",
        name: clean(b.name, 70),
        sport: clean(b.sport, 32),
        country: clean(b.country, 2),
        pb5: clean(b.pb5, 24),
        pb10: clean(b.pb10, 24),
        pbHalf: clean(b.pbHalf, 24),
        pbFull: clean(b.pbFull, 24),
        reminders: !!b.reminders,
        alertFields: (Array.isArray(b.alertFields) ? b.alertFields : []).filter(
          /** Keep only supported change-notification field names. */
          (k) =>
            [
              "status",
              "date",
              "endDate",
              "time",
              "price",
              "city",
              "venue",
              "currency",
            ].includes(k),
        ),
      };
      await db
        .prepare(
          "INSERT INTO passport(uid,payload) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET payload=excluded.payload",
        )
        .bind(uid, JSON.stringify(obj))
        .run();
      return json({ ok: true });
    }
    if (path === "request") return json(await submit(db, uid, b), 201);
    if (path === "refresh") {
      const id = clean(b.id);
      return json(
        canCheck(id)
          ? await checkOfficial(db, id)
          : await refreshRun(db, env, id),
      );
    }
    needAdmin(req, env);
    if (path === "moderate") return json(await moderate(db, uid, b));
    if (path === "enrich")
      return json(await enrichment(db, env, clean(b.id), uid));
    if (path === "sync")
      return json(
        await syncPartner(
          db,
          env,
          Math.max(1, Math.floor(Number(b.page) || 1)),
        ),
      );
    if (path === "import") {
      if (!Array.isArray(b.events) || !b.events.length || b.events.length > 250)
        reject(400, "Choose a JSON array of 1–250 events.");
      const ids = new Set();
      const known = new Set((await races(db)).map(/* Index existing IDs so a repeated import updates the same edition. */ (r) => r.id));
      const records = b.events.map(/* Validate an incoming ID and normalize its authorized event fields. */ (x) => {
        const sourceId = clean(x.id || x.sourceId, 100);
        if (!byId(sourceId) || ids.has(sourceId))
          reject(400, "Every event needs a distinct stable ID.");
        ids.add(sourceId);
        const id =
          known.has(sourceId) || sourceId.startsWith("we-")
            ? sourceId
            : "we-" + sourceId;
        return record(
          {
            ...x,
            sourceId,
            exportable: b.allowExports === true && x.exportable === true,
          },
          "Authorized catalog import",
          id,
        );
      });
      return json(await ingest(db, records, "Authorized catalog import"));
    }
    if (path === "key") {
      const label = clean(b.label, 100);
      if (!label) reject(400, "Enter a partner name.");
      const tier = b.tier === "production" ? "production" : "sandbox";
      const raw =
        "we_" +
        (tier === "sandbox" ? "test_" : "live_") +
        crypto.randomUUID().replaceAll("-", "") +
        crypto.randomUUID().slice(0, 8);
      await db
        .prepare(
          "INSERT INTO partner_key(hash,label,scope,tier,created) VALUES(?,?,?,?,?)",
        )
        .bind(
          await digest(raw),
          label,
          b.export ? "events.read dataset.export" : "events.read",
          tier,
          now(),
        )
        .run();
      return json({ key: raw });
    }
    if (path === "revoke") {
      await db
        .prepare("UPDATE partner_key SET active=0 WHERE hash=?")
        .bind(clean(b.hash))
        .run();
      return json({ ok: true });
    }
    reject(404, "Unknown endpoint.");
  } catch (e) {
    if (e.code === "23505" || /UNIQUE constraint failed/.test(e.message || ""))
      return json(
        { error: "This rating or ownership decision is already recorded." },
        409,
      );
    if (!e.status) console.error("Race service error", e.name, e.message);
    return json(
      {
        code: e.feature ? "FEATURE_NOT_READY" : undefined,
        feature: e.feature,
        error: e.status
          ? e.message
          : "The service could not complete this request.",
      },
      e.status || 500,
    );
  }
}
