/* Authenticate Vercel's scheduled request before running the shared race refresh. */
import { timingSafeEqual } from "node:crypto";

/** Require the bearer secret that Vercel attaches to production cron invocations. */
export function allowsSourceBatch(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from("Bearer " + secret);
  const actual = Buffer.from(request.headers.get("authorization") || "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Convert an authenticated scheduled GET into the existing JSON refresh operation. */
export function cronRequest(request) {
  const headers = { "Cache-Control": "no-store" };
  if (request.method !== "GET") {
    return new Response("Use GET.", { status: 405, headers: { ...headers, Allow: "GET" } });
  }
  if (!allowsSourceBatch(request)) {
    return new Response("Unauthorized", { status: 401, headers });
  }
  return new Request(new URL("/api/source-checks", request.url), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: request.headers.get("authorization"),
    },
    body: "{}",
  });
}
