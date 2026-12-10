/* Exercise the Supabase email-code flow, cookies and identity boundaries with a local provider fixture. */
import assert from "node:assert/strict";
import { authenticatedRequest, handleAuth, withAuthHeaders } from "../lib/vercel/auth.js";

const env = { SUPABASE_URL: "https://fixture.supabase.co", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture" };
const origin = "https://race.example.test";
const email = "runner@example.test";
const uid = "f4021ebb-3779-492f-807f-5a87cd287907";
const user = { id: uid, aud: "authenticated", email, email_confirmed_at: new Date().toISOString() };
const token = ["header", JSON.stringify({ sub: uid, exp: Math.floor(Date.now() / 1000) + 3600 }), "sig"]
  .map(/* Build an opaque-looking token for the simulated Auth service. */ (part) => Buffer.from(part).toString("base64url")).join(".");
const cookies = new Map();
let emailVerified = true;
let providerCalls = 0;

/** Construct an application request, optionally with this browser's cookie jar. */
function request(path, body, useCookies = false, extra = {}) {
  const headers = { ...extra };
  if (useCookies) headers.cookie = [...cookies].map(/* Serialize one cookie for the request. */ ([name, value]) => name + "=" + value).join("; ");
  if (body === undefined) return new Request(origin + "/api/" + path, { headers });
  return new Request(origin + "/api/" + path, {
    method: "POST", headers: { origin, "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
  });
}

/** Apply the session cookies emitted by the SDK as a browser would. */
function receive(response) {
  for (const line of response.headers.getSetCookie()) {
    assert.match(line, /HttpOnly/i);
    assert.match(line, /Secure/i);
    const pair = line.split(";")[0], pos = pair.indexOf("=");
    cookies.set(pair.slice(0, pos), pair.slice(pos + 1));
  }
}

/** Simulate the Supabase API and reject credentials that the fixture never issued. */
async function provider(url, options) {
  providerCalls++;
  const path = new URL(url).pathname;
  const body = options.body ? JSON.parse(options.body) : {};
  if (path === "/auth/v1/otp") {
    assert.equal(body.email, email);
    return Response.json({});
  }
  if (path === "/auth/v1/verify" && body.token === "004321" && body.type === "email") {
    return Response.json({ access_token: token, refresh_token: "test-refresh-token", expires_in: 3600,
      token_type: "bearer", user });
  }
  if (path === "/auth/v1/user" && new Headers(options.headers).get("authorization") === "Bearer " + token) {
    return Response.json({ ...user, email_confirmed_at: emailVerified ? user.email_confirmed_at : null });
  }
  if (path === "/auth/v1/logout") return new Response(null, { status: 204 });
  return Response.json({ code: "otp_expired", message: "Invalid credentials" }, { status: 403 });
}

const original = globalThis.fetch;
globalThis.fetch = provider;
try {
  const status = await handleAuth(request("auth/status"), "auth/status", {});
  assert.deepEqual(await status.json(), { ready: false });
  const forged = await authenticatedRequest(request("me", undefined, false, {
    "oai-authenticated-user-id": uid, "oai-authenticated-user-email": email,
  }), env);
  assert.equal(forged.headers.get("oai-authenticated-user-id"), null);
  const crossOrigin = await handleAuth(request("auth/code", { email }, false, { origin: "https://outside.test" }), "auth/code", env);
  assert.equal(crossOrigin.status, 403);
  assert.equal(providerCalls, 0);
  const start = await handleAuth(request("auth/code", { email }), "auth/code", env);
  assert.equal(start.status, 200); receive(start);
  const bad = await handleAuth(request("auth/verify", { email, code: "000000" }, true), "auth/verify", env);
  assert.equal(bad.status, 400);
  assert.equal((await bad.json()).error, "invalid_code");
  const verified = await handleAuth(request("auth/verify", { email, code: "004321" }, true), "auth/verify", env);
  assert.equal(verified.status, 200); receive(verified);
  const write = request("favorite", { race: "fixture" }, true);
  Object.defineProperty(write, "url", { value: "https://public.example/api/favorite" });
  const trusted = await authenticatedRequest(write, env);
  assert.equal(trusted.url, write.url);
  assert.equal(trusted.headers.get("oai-authenticated-user-id"), "supabase:" + uid);
  assert.equal(trusted.headers.get("oai-authenticated-user-email"), email);
  assert.deepEqual(await trusted.json(), { race: "fixture" });
  emailVerified = false;
  const unverified = await authenticatedRequest(request("me", undefined, true), env);
  assert.equal(unverified.headers.get("oai-authenticated-user-email"), null);
  const refreshed = new Headers({ "Set-Cookie": "first=1" });
  refreshed.append("Set-Cookie", "second=2");
  const wrapped = withAuthHeaders(Response.json({ ok: true }), refreshed);
  assert.equal(wrapped.headers.getSetCookie().length, 2);
  assert.equal(wrapped.headers.get("Cache-Control"), "private, no-store");
  const logout = await handleAuth(request("auth/signout", {}, true), "auth/signout", env);
  assert.equal(logout.status, 303); receive(logout);
  assert.equal((await authenticatedRequest(request("me", undefined, true), env)).headers.get("oai-authenticated-user-id"), null);
} finally { globalThis.fetch = original; }
console.log("Passed email code, signed-in runner, confirmed email, request origin, session cookie and sign-out checks.");
