/* Authenticate email codes through Supabase and forward verified identities into the race API. */
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { loginDestination } from "../auth-links.js";

const sessionCookie = "__Host-worldendurance";
const noStore = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

/** Configure a request-scoped server client and collect any rotated session cookies. */
function serverAuth(request, env, responseHeaders) {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createServerClient(url, key, {
    cookieOptions: { name: sessionCookie, httpOnly: true, secure: true, sameSite: "lax", path: "/" },
    cookies: {
      /** Read the cookie chunks sent by this browser. */
      getAll() { return parseCookieHeader(request.headers.get("cookie") || ""); },
      /** Propagate every cookie chunk and cache directive emitted during refresh or sign-out. */
      setAll(cookies, cacheHeaders) {
        for (const { name, value, options } of cookies) {
          responseHeaders.append("Set-Cookie", serializeCookieHeader(name, value, options));
        }
        for (const [name, value] of Object.entries(cacheHeaders || {})) responseHeaders.set(name, value);
      },
    },
  });
}

/** Return uncached API output along with cookies refreshed during identity verification. */
export function withAuthHeaders(response, authHeaders) {
  if (!authHeaders.has("set-cookie")) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of authHeaders) {
    if (name !== "set-cookie") headers.set(name, value);
  }
  for (const cookie of authHeaders.getSetCookie()) headers.append("set-cookie", cookie);
  headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, { headers, status: response.status });
}

/** Discard untrusted identity headers and use the Supabase Auth server's current user record. */
export async function authenticatedRequest(request, env, responseHeaders = new Headers()) {
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (name.startsWith("oai-authenticated-user-") || name === "oai-sites-authorization") headers.delete(name);
  }
  if (parseCookieHeader(headers.get("cookie") || "").some(
    /* Avoid a provider request on anonymous visits. */ ({ name }) => name === sessionCookie || name.startsWith(sessionCookie + "."),
  )) {
    const client = serverAuth(request, env, responseHeaders);
    if (client) {
      const { data: { user } } = await client.auth.getUser();
      if (user?.id && user.email && user.email_confirmed_at) {
        headers.set("oai-authenticated-user-id", "supabase:" + user.id);
        headers.set("oai-authenticated-user-email", user.email);
      }
    }
  }
  return new Request(request.url, {
    method: request.method, headers, body: request.body, duplex: "half", signal: request.signal,
  });
}

/** Map provider errors to stable, localizable UI states without disclosing account existence. */
function failure(error, verifying) {
  if (error.status === 429) return ["rate_limit", 429];
  if (verifying && [400, 401, 403, 422].includes(error.status)) return ["invalid_code", 400];
  return ["unavailable", 503];
}

/** Start passwordless email sign-in, exchange a code or end the current browser session. */
export async function handleAuth(request, path, env) {
  const url = new URL(request.url);
  const headers = new Headers(noStore);
  if (path === "auth/signin" && request.method === "GET") {
    const next = loginDestination(url.searchParams.get("return_to"));
    headers.set("Location", (next.startsWith("/zh") ? "/zh" : "/en") + "/login?return_to=" + encodeURIComponent(next));
    return new Response(null, { status: 303, headers });
  }
  if (!["auth/status","auth/code","auth/verify","auth/signout"].includes(path)) {
    return Response.json({ error: "unknown_action" }, { status: 404, headers });
  }
  const client = serverAuth(request, env, headers);
  if (path === "auth/status" && request.method === "GET") return Response.json({ ready: !!client }, { headers });
  if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405, headers });
  if (request.headers.get("origin") !== url.origin) return Response.json({ error: "origin" }, { status: 403, headers });
  if (!client) return Response.json({ error: "not_ready" }, { status: 503, headers });
  if (path === "auth/signout") {
    // Revoke the current refresh token and remove HTTP-only session cookies.
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) return Response.json({ error: "unavailable" }, { status: 503, headers });
    if (request.headers.get("accept") === "application/json") return Response.json({ ok: true }, { headers });
    headers.set("Location", "/en");
    return new Response(null, { status: 303, headers });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "invalid_request" }, { status: 415, headers });
  }
  const body = await request.json().catch(/* Treat invalid JSON as a bad form submission. */ () => null);
  const email = String(body?.email || "").trim();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "invalid_email" }, { status: 400, headers });
  }
  const verifying = path === "auth/verify";
  const token = String(body?.code || "").trim();
  if (verifying && !/^\d{6,10}$/.test(token)) return Response.json({ error: "invalid_code" }, { status: 400, headers });
  const { error } = verifying
    ? await client.auth.verifyOtp({ email, token, type: "email" })
    : await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    const [code, status] = failure(error, verifying);
    return Response.json({ error: code }, { status, headers });
  }
  return Response.json({ ok: true }, { headers });
}
