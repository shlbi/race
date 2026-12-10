/* Read allowlisted public event pages and interpret source-specific race facts. */
import { getRace, now, reject } from "./db";
import { ingest } from "./providers";
import seed from "./catalog.json";
const ids = new Set([
  "run-run-rudolph-2026-12-19",
  "charlotte-10-miler-4-mile-run-2027-02-20",
  "ccc-2027-08-25",
  "chianti-ultra-trail-2027-03-20",
  "mut-100-2027-05-29",
  "umstead-100-2027-04-03",
  "elizabeth-8k-2027-04-24",
]);
/** Check whether this edition has a configured official-page reader. */
export const canCheck = (id) => ids.has(id);
/** Extract event JSON-LD from the organizer's HTML. */
export function readEvent(html) {
  const scripts = html.matchAll(
    /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi,
  );
  let found;
  /** Search nested JSON-LD objects for an event with a usable date. */
  function search(obj) {
    if (!obj || typeof obj !== "object" || found) return;
    if (
      [obj["@type"]]
        .flat()
        .some(/* Recognize supported schema.org event types. */ (t) => /^(SportsEvent|Event)$/.test(String(t))) &&
      /^\d{4}-\d{2}-\d{2}/.test(obj.startDate)
    ) {
      found = obj;
      return;
    }
    for (const next of Array.isArray(obj) ? obj : Object.values(obj))
      if (typeof next === "object") search(next);
  }
  for (const m of scripts) {
    try {
      search(JSON.parse(m[1]));
    } catch {}
    if (found) break;
  }
  return found;
}
/** Follow organizer path redirects only on the configured HTTPS site, with one deadline for the chain. */
async function officialPage(address) {
  const source = new URL(address);
  const signal = AbortSignal.timeout(12000);
  let url = source;
  for (let hop = 0; hop <= 4; hop++) {
    const response = await fetch(url.href, { headers: { Accept: "text/html" }, redirect: "manual", signal });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    await response.body?.cancel();
    const location = response.headers.get("location");
    if (!location) break;
    const target = new URL(location, url);
    if (target.origin !== source.origin || target.username || target.password) break;
    url = target;
  }
  reject(502, "The organizer redirected outside the supported event page.");
}
/** Throttle official-page reads and apply a successful check to the existing edition. */
export async function checkOfficial(db, id) {
  const source = seed.find(/* Find the edition's pinned official source URL. */ (r) => r.id === id);
  if (!source || !ids.has(id))
    reject(400, "This listing links directly to its official source.");
  const lock = await db
    .prepare(
      "INSERT INTO sync_gate(channel,stamp) VALUES(?,?) ON CONFLICT(channel) DO UPDATE SET stamp=excluded.stamp WHERE sync_gate.stamp<?",
    )
    .bind("official:" + id, Date.now(), Date.now() - 60000)
    .run();
  if (!lock.meta.changes) {
    const recent = await getRace(db, id);
    if (Date.now() - Date.parse(recent.checkedAt) < 60000)
      return { ...recent, cached: true };
    reject(429, "Please retry in a minute.");
  }
  const res = await officialPage(source.url);
  if (!res.ok) reject(502, "Organizer responded with HTTP " + res.status + ".");
  const reader = res.body.getReader(),
    decoder = new TextDecoder();
  let html = "",
    size = 0;
  while (true) {
    let { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 3300000) {
      await reader.cancel();
      break;
    }
    html += decoder.decode(value, { stream: true });
  }
  html += decoder.decode();
  return applyOfficial(db, source, html);
}
/** Validate the edition, derive supported facts and persist the same race ID. */
export async function applyOfficial(db, source, html) {
  const id = source.id;
  let obj = readEvent(html);
  const closedUmstead =
    id === "umstead-100-2027-04-03" &&
    /for 2027 are over\. The race is full\./i.test(
      html.replace(/<[^>]*>/g, " "),
    );
  if (closedUmstead && !obj) obj = { startDate: source.date };
  if (!obj)
    reject(
      502,
      "The organizer has no readable structured event details on this page.",
    );
  const live = await db
    .prepare("SELECT payload FROM race_feed WHERE id=?")
    .bind(id)
    .first();
  const old = live ? JSON.parse(live.payload) : source;
  const offer = [obj.offers].flat().filter(Boolean);
  const avail = offer.map(/* Extract the availability term from an offer URI. */ (o) =>
    String(o.availability || "")
      .split("/")
      .pop(),
  );
  let status;
  if (closedUmstead) status = "closed";
  else if (
    id === "elizabeth-8k-2027-04-24" &&
    obj.startDate.startsWith(source.date) &&
    /registration-fees__pricing-sub-event-block-conditions-text[^>]*>\s*Now registering/i.test(
      html,
    )
  )
    status = "open";
  else if (avail.some(/* Identify offers that explicitly permit registration. */ (v) => ["InStock", "LimitedAvailability"].includes(v)))
    status = "open";
  else if (
    avail.length &&
    avail.every(/* Recognize offers that are explicitly unavailable. */ (v) => ["SoldOut", "OutOfStock", "Discontinued"].includes(v))
  )
    status = "closed";
  const date = obj.startDate.slice(0, 10),
    endDate = obj.endDate?.slice(0, 10) || date,
    checkedAt = now();
  const next = {
    ...old,
    date,
    endDate: endDate < date ? date : endDate,
    checkedAt,
    registrationCheckedAt: status
      ? checkedAt
      : old.registrationCheckedAt || old.checkedAt,
  };
  if (Math.abs(Date.parse(date) - Date.parse(source.date)) > 120 * 86400000)
    reject(
      409,
      "The organizer page now appears to describe a different edition.",
    );
  const localTime = obj.startDate.match(/T(\d\d):(\d\d)/);
  if (localTime && localTime[1] + localTime[2] !== "0000") {
    const h = Number(localTime[1]);
    next.time = (h % 12 || 12) + ":" + localTime[2] + (h >= 12 ? " PM" : " AM");
  }
  if (status) next.status = status;
  await ingest(db, [next], "Official event page");
  return { ...(await getRace(db, id)), checkedAt };
}
