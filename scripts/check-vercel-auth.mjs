/* Verify Vercel OAuth state, verified identities and session boundaries without external credentials. */
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { authenticatedRequest, handleAuth } from "../lib/vercel/auth.js";

const env = { GITHUB_CLIENT_ID: "test", GITHUB_CLIENT_SECRET: "test", AUTH_SECRET: randomBytes(32).toString("hex") };
const origin = "https://race.example.test";

/** Construct a browser request for an account route. */
function request(path, options) {
  return new Request(origin + "/api/" + path, options);
}

/** Extract the named cookie pair as sent by a browser on its next request. */
function cookiePair(response, name) {
  const cookies = response.headers.getSetCookie();
  const entry = cookies.find(/* Match the exact host-only cookie. */ (line) => line.startsWith(name + "="));
  assert.ok(entry?.includes("HttpOnly") && entry.includes("Secure") && entry.includes("SameSite=Lax"));
  return entry.split(";")[0];
}

const forged = request("admin", { headers: { "oai-authenticated-user-id": "admin", "oai-authenticated-user-email": "a@b.test", "oai-sites-authorization": "Bearer fake" } });
assert.equal(authenticatedRequest(forged, env).headers.get("oai-authenticated-user-id"), null);
assert.equal(authenticatedRequest(forged, env).headers.get("oai-sites-authorization"), null);
const start = await handleAuth(request("auth/signin?return_to=https://other.example"), "auth/signin", env);
assert.equal(start.status, 302);
const target = new URL(start.headers.get("Location"));
assert.equal(target.origin, "https://github.com");
assert.equal(target.searchParams.get("redirect_uri"), origin + "/api/auth/callback");
const state = target.searchParams.get("state");
const cookie = cookiePair(start, "__Host-race-oauth");
const wrong = await handleAuth(request("auth/callback?code=test&state=wrong", { headers: { cookie } }), "auth/callback", env);
assert.equal(wrong.status, 400);
const callback = request("auth/callback?code=test&state=" + state, { headers: { cookie } });
const originalFetch = globalThis.fetch;
let verified = false;
try {
  /** Simulate GitHub's exchange and return an explicitly verified or unverified email. */
  globalThis.fetch = async (endpoint, options) => {
    if (endpoint.endsWith("/access_token")) {
      const verifier = options.body.get("code_verifier");
      assert.equal(createHash("sha256").update(verifier).digest("base64url"), target.searchParams.get("code_challenge"));
      return Response.json({ access_token: "test-grant" });
    }
    assert.equal(options.headers.Authorization, "Bearer test-grant");
    return Response.json(endpoint.endsWith("/user") ? { id: 12345 } : [{ email: "admin@example.test", primary: true, verified }]);
  };
  assert.equal((await handleAuth(callback, "auth/callback", env)).status, 403);
  verified = true;
  const signed = await handleAuth(callback, "auth/callback", env);
  assert.equal(signed.status, 303);
  assert.equal(signed.headers.get("Location"), "/en");
  const session = cookiePair(signed, "__Host-race-session");
  const headers = { cookie: session };
  // Next exposes the public request URL even when its internal transport uses a different origin.
  const write = new Request("http://localhost:3000/api/favorite", {
    method: "POST", headers: { ...headers, origin }, body: "{}",
  });
  Object.defineProperty(write, "url", { value: origin + "/api/favorite" });
  const forwarded = authenticatedRequest(write, env);
  assert.equal(forwarded.url, write.url);
  assert.equal(forwarded.headers.get("oai-authenticated-user-id"), "github:12345");
  assert.equal(await forwarded.text(), "{}");
  const client = authenticatedRequest(request("me", { headers }), env);
  assert.equal(client.headers.get("oai-authenticated-user-id"), "github:12345");
  assert.equal(client.headers.get("oai-authenticated-user-email"), "admin@example.test");
  assert.equal(authenticatedRequest(request("me", { headers: { cookie: session + ".tampered" } }), env).headers.has("oai-authenticated-user-id"), false);
  assert.equal(authenticatedRequest(new Request("https://other.test/api/me", { headers }), env).headers.has("oai-authenticated-user-id"), false);
  assert.equal((await handleAuth(request("auth/signout", { method: "POST" }), "auth/signout", env)).status, 403);
  const logout = await handleAuth(request("auth/signout", { method: "POST", headers: { origin } }), "auth/signout", env);
  assert.ok(logout.headers.get("set-cookie").includes("Max-Age=0"));
} finally {
  globalThis.fetch = originalFetch;
}
console.log("Passed Vercel account checks for OAuth state, PKCE, verified email, session integrity, host boundaries and sign-out.");
