/* Read and write D1 records for races, runners and partner integrations. */
import seed from "./catalog.json";
import { filtered, safeLink, statuses, sports, today } from "./model";
export class Problem extends Error {
  /** Attach the HTTP status that callers should return for a known service error. */
  constructor(status, message, feature) {
    super(message);
    this.status = status;
    this.feature = feature;
  }
}
/** Abort a request with a client-visible problem and status. */
export const reject = (status, message, feature) => {
  throw new Problem(status, message, feature);
};
/** Generate an ISO timestamp for a database write. */
export const now = () => new Date().toISOString();
/** Normalize text and enforce the field's length limit. */
export const clean = (s, max = 300) =>
  String(s ?? "")
    .trim()
    .slice(0, max);
/** Read the result rows from a prepared D1 statement. */
export const all = async (stmt) => (await stmt.all()).results || [];
/** Merge seed records, feed refreshes, approved overrides and published ratings by race ID. */
export async function races(db) {
  const values = new Map(
    seed.map(/* Index the seed record and require an explicit downstream export grant. */ (r) => [
      String(r.id),
      { ...r, exportable: r.exportable === true },
    ]),
  );
  const [feed, over, reviews] = await Promise.all([
    all(db.prepare("SELECT payload FROM race_feed")),
    all(db.prepare("SELECT id,payload FROM race_override")),
    all(
      db.prepare(
        "SELECT race,AVG(CAST(payload ->> 'rating' AS REAL)) rating,COUNT(*) votes FROM request WHERE state='approved' AND kind='review' AND CAST(payload ->> 'rating' AS REAL)>0 GROUP BY race",
      ),
    ),
  ]);
  for (const row of feed) {
    const r = JSON.parse(row.payload);
    values.set(r.id, { ...values.get(r.id), ...r });
  }
  for (const row of over) {
    const r = values.get(row.id);
    if (r) Object.assign(r, JSON.parse(row.payload));
  }
  for (const x of reviews) {
    const r = values.get(x.race);
    if (r) {
      r.rating = Number(x.rating);
      r.votes = x.votes;
    }
  }
  return [...values.values()];
}
/** Look up one merged edition or report that it is unavailable. */
export async function getRace(db, id) {
  const a = (await races(db)).find(/* Match the canonical edition ID. */ (x) => x.id === id);
  if (!a) reject(404, "Race not found");
  return a;
}
/** Read the user ID supplied by the trusted hosting edge. */
export const uidFrom = (req) =>
  req.headers.get("oai-authenticated-user-id") || "";
/** Require both a signed-in identity and the configured owner email. */
export const isAdmin = (req, env) =>
  !!env.ADMIN_EMAIL &&
  !!uidFrom(req) &&
  String(
    req.headers.get("oai-authenticated-user-email") || "",
  ).toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
/** Require an authenticated visitor before accessing private data. */
export const needUser = (req) =>
  uidFrom(req) || reject(401, "Sign in to continue.");
/** Restrict administrative operations to the configured owner. */
export const needAdmin = (req, env) =>
  isAdmin(req, env) || reject(403, "Administrator access required.");
/** Check that an ISO date is a real calendar day. */
export function dateVal(s) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
/** Normalize and validate an organizer submission or authorized import. */
export function record(raw, source, id) {
  const r = {
    id,
    title: clean(raw.title, 200),
    titleZh: clean(raw.titleZh, 200),
    date: clean(raw.date, 10),
    endDate: clean(raw.endDate, 10),
    city: clean(raw.city, 100),
    country: clean(raw.country, 2).toUpperCase(),
    region: clean(raw.region, 100),
    sport: sports.includes(raw.sport) ? raw.sport : "Other",
    url: safeLink(raw.url),
    source,
    sourceId: clean(raw.sourceId || id),
    checkedAt: now(),
    host: clean(raw.host, 180),
    venue: clean(raw.venue, 180),
    distances: clean(raw.distances, 180),
    description: clean(raw.description, 3000),
    descriptionZh: clean(raw.descriptionZh, 3000),
    status: statuses.includes(raw.status) ? raw.status : "unknown",
    format: clean(raw.format, 40) || "In person",
    course: clean(raw.course, 80),
    difficulty: clean(raw.difficulty, 50),
    certification: clean(raw.certification, 160),
    currency: clean(raw.currency || "USD", 3),
    price:
      raw.price != null &&
      raw.price !== "" &&
      Number.isFinite(+raw.price) &&
      +raw.price >= 0
        ? +raw.price
        : null,
    exportable: raw.exportable === true,
  };
  if (
    !r.title ||
    !dateVal(r.date) ||
    !r.url ||
    !r.city ||
    !/^[A-Z]{2}$/.test(r.country)
  )
    reject(
      400,
      "Add a race name, valid date, city, country code and official URL.",
    );
  if (r.endDate && (!dateVal(r.endDate) || r.endDate < r.date))
    reject(400, "End date must be on or after the start.");
  for (const [k, min, max] of [
    ["lat", -90, 90],
    ["lon", -180, 180],
    ["altitude", -500, 10000],
  ]) {
    if (
      raw[k] != null &&
      raw[k] !== "" &&
      Number.isFinite(+raw[k]) &&
      +raw[k] >= min &&
      +raw[k] <= max
    )
      r[k] = +raw[k];
  }
  if (raw.coordinateType === "venue") r.coordinateType = "venue";
  return r;
}
/** Identify changed fields eligible for runner notifications. */
export function changes(a, b) {
  const keys = [
    "date",
    "endDate",
    "time",
    "city",
    "venue",
    "price",
    "currency",
    "status",
  ];
  return keys.filter(/* Compare old and new values after normalizing missing fields. */ (k) => (a?.[k] ?? "") !== (b[k] ?? ""));
}
/** Load only the current runner's passport, favorites, requests and subscribed changes. */
export async function privateState(db, req, env) {
  const uid = uidFrom(req);
  const features = { runsignup: !!(env.RSU_API_REG && env.RSU_API_REG_SECRET), mail: !!(env.RESEND_API_KEY && env.ALERT_FROM) };
  if (!uid)
    return {
      signedIn: false,
      features,
      favorites: [],
      requests: [],
      notifications: [],
      profile: {},
      admin: false,
    };
  const [p, f, requests, notes] = await Promise.all([
    db.prepare("SELECT payload FROM passport WHERE uid=?").bind(uid).first(),
    all(db.prepare("SELECT race,alerts FROM favorite WHERE uid=?").bind(uid)),
    all(
      db
        .prepare(
          "SELECT id,kind,race,payload,state,created FROM request WHERE uid=? ORDER BY created DESC LIMIT 100",
        )
        .bind(uid),
    ),
    all(
      db
        .prepare(
          "SELECT c.race,c.fields,c.created FROM race_change c JOIN favorite f ON f.race=c.race WHERE f.uid=? AND f.alerts=1 ORDER BY c.created DESC LIMIT 100",
        )
        .bind(uid),
    ),
  ]);
  const profile = p ? JSON.parse(p.payload) : {};
  const notifications = notes
    .map(/* Decode the list of fields changed by a source update. */ (n) => ({ ...n, fields: JSON.parse(n.fields) }))
    .filter(
      /** Select updates that overlap the runner's alert preferences. */
      (n) =>
        !profile.alertFields ||
        n.fields.some(/* Test whether a changed field belongs to the subscription. */ (k) => profile.alertFields.includes(k)),
    );
  return {
    signedIn: true,
    features,
    admin: isAdmin(req, env),
    name: profile.name || "Runner",
    profile,
    favorites: f,
    requests: requests.map(/* Decode a request body for its owner’s history. */ (x) => ({ ...x, payload: JSON.parse(x.payload) })),
    notifications,
  };
}
/** Serialize the permitted event fields for a CSV export. */
export function csv(rows) {
  const fields = [
    "id",
    "title",
    "date",
    "endDate",
    "city",
    "region",
    "country",
    "sport",
    "distances",
    "status",
    "source",
    "url",
    "checkedAt",
  ];
  /** Neutralize formula prefixes and escape CSV quotes. */
  const esc = (v) => {
    let s = String(v ?? "");
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [fields, ...rows.map(/* Build a CSV row in the documented field order. */ (r) => fields.map(/* Escape one exported event field. */ (k) => esc(r[k])))]
    .map(/* Join escaped cells into one CSV record. */ (a) => a.join(","))
    .join("\r\n");
}
/** Hash a bearer credential before lookup or storage. */
export async function digest(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), /* Format one digest byte as two hexadecimal digits. */ (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
