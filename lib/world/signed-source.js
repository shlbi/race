/* Verify signed observations from the external official-source checker. */
import { applyOfficial, canCheck } from "./official";
import seed from "./catalog.json";
import { reject } from "./db";
/** Authenticate a timestamped source batch and apply observations only to configured official URLs. */
export async function verifiedSourceBatch(db, env, req, body) {
  if (!env.SOURCE_SYNC_SIGNING_KEY)
    reject(503, "Source worker is not configured.");
  if (typeof body.envelope !== "string" || body.envelope.length > 500000)
    reject(400, "Invalid source envelope.");
  const hex = req.headers.get("x-source-signature") || "";
  if (!/^[a-f0-9]{64}$/.test(hex)) reject(401, "Source signature required.");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env.SOURCE_SYNC_SIGNING_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const sig = Uint8Array.from(hex.match(/../g), /* Decode one hexadecimal signature byte for HMAC verification. */ (v) => parseInt(v, 16));
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      sig,
      new TextEncoder().encode(body.envelope),
    ))
  )
    reject(401, "Invalid source signature.");
  const data = JSON.parse(body.envelope);
  if (
    !Number.isFinite(data.time) ||
    Math.abs(Date.now() / 1000 - data.time) > 300 ||
    !Array.isArray(data.items) ||
    data.items.length > 7
  )
    reject(400, "Expired or invalid source check.");
  const output = [];
  for (const item of data.items) {
    const src = seed.find(/* Resolve each signed observation to its pinned catalog edition. */ (x) => x.id === item.id);
    if (
      !canCheck(item.id) ||
      !src ||
      src.url !== item.url ||
      typeof item.html !== "string"
    )
      reject(400, "Unknown source.");
    const recent = await db
      .prepare("SELECT fetched_at FROM race_feed WHERE id=?")
      .bind(item.id)
      .first();
    if (recent && Date.parse(recent.fetched_at) >= data.time * 1000) {
      output.push({ id: item.id, cached: true });
      continue;
    }
    try {
      const updated = await applyOfficial(db, src, item.html);
      output.push({
        id: item.id,
        date: updated.date,
        time: updated.time || null,
        status: updated.status,
        checkedAt: updated.checkedAt,
      });
    } catch (e) {
      output.push({ id: item.id, error: e.message });
    }
  }
  return { results: output };
}
