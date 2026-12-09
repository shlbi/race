/* Authenticate Vercel visitors with GitHub OAuth and an HTTP-only signed session. */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const sessionName = "__Host-race-session";
const stateName = "__Host-race-oauth";
const sessionSeconds = 12 * 60 * 60;
const flowSeconds = 10 * 60;

/** Read a single cookie without accepting ambiguous values from overlapping paths. */
function cookie(request, name) {
  const matches = (request.headers.get("cookie") || "").split(";")
    .map(/* Trim whitespace between cookies. */ (part) => part.trim())
    .filter(/* Select cookies with the complete matching name. */ (part) => part.startsWith(name + "="));
  return matches.length === 1 ? matches[0].slice(name.length + 1) : "";
}

/** Sign the encoded claims separately for each cookie purpose. */
function signature(secret, purpose, payload) {
  return createHmac("sha256", secret).update(purpose + "." + payload).digest();
}

/** Bind expiring claims to the current host and cookie purpose. */
function encode(secret, purpose, claims, seconds) {
  const payload = Buffer.from(JSON.stringify({ ...claims, exp: Date.now() + seconds * 1000 })).toString("base64url");
  return payload + "." + signature(secret, purpose, payload).toString("base64url");
}

/** Verify the signed expiry and origin before accepting cookie claims. */
function readClaims(request, name, secret) {
  if (!secret || secret.length < 32) return null;
  const raw = cookie(request, name);
  if (raw.length > 4096) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [payload, mac] = parts;
  const expected = signature(secret, name, payload);
  const provided = Buffer.from(mac, "base64url");
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    return claims.exp > Date.now() && claims.origin === new URL(request.url).origin ? claims : null;
  } catch {
    return null;
  }
}

/** Scope authentication cookies to this HTTPS host and exclude client-side JavaScript. */
function setCookie(headers, name, value, seconds) {
  headers.append("Set-Cookie", name + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + seconds);
}

/** Pass server-verified identities into the shared service after discarding all caller-supplied identities. */
export function authenticatedRequest(request, env) {
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (name.startsWith("oai-authenticated-user-") || name === "oai-sites-authorization") headers.delete(name);
  }
  const claims = readClaims(request, sessionName, env.AUTH_SECRET);
  if (claims && /^github:\d+$/.test(claims.id)) {
    headers.set("oai-authenticated-user-id", claims.id);
    headers.set("oai-authenticated-user-email", claims.email);
  }
  // NextRequest can expose a normalized public URL while its native Request retains an internal host.
  // Use the same origin for session verification and the service's same-origin write check.
  return new Request(request.url, {
    method: request.method,
    headers,
    body: request.body,
    duplex: "half",
    signal: request.signal,
  });
}

/** Limit post-login navigation to localized race pages on this origin. */
function destination(value) {
  return value && value.length < 1200 && /^\/(en|zh)([/?#]|$)/.test(value) && !/[\\\r\n]/.test(value) ? value : "/en";
}

/** Return a private, noncacheable response for an OAuth action. */
function result(status, message, headers) {
  return new Response(message, { status, headers });
}

/** Handle login, callback and same-origin sign-out without storing a provider access token. */
export async function handleAuth(req, path, env) {
  const url = new URL(req.url);
  const headers = new Headers({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" });
  if (path === "auth/signout") {
    if (req.method !== "POST") return result(405, "Sign out from the account menu.", headers);
    if (req.headers.get("origin") !== url.origin) return result(403, "Invalid sign-out origin.", headers);
    setCookie(headers, sessionName, "", 0);
    headers.set("Location", "/en");
    return result(303, null, headers);
  }
  if (!["auth/signin", "auth/callback"].includes(path)) return result(404, "Unknown account action.", headers);
  if (req.method !== "GET") return result(405, "Use GET.", headers);
  const secret = env.AUTH_SECRET;
  if (!secret || secret.length < 32 || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return result(503, "Runner sign-in needs GitHub OAuth credentials and an AUTH_SECRET of at least 32 characters.", headers);
  }
  const redirect = url.origin + "/api/auth/callback";
  if (path === "auth/signin") {
    const state = randomBytes(32).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const login = new URL("https://github.com/login/oauth/authorize");
    login.search = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID, redirect_uri: redirect, scope: "user:email",
      state, code_challenge: challenge, code_challenge_method: "S256",
    }).toString();
    const flow = { origin: url.origin, state, verifier, to: destination(url.searchParams.get("return_to")) };
    setCookie(headers, stateName, encode(secret, stateName, flow, flowSeconds), flowSeconds);
    headers.set("Location", login.href);
    return result(302, null, headers);
  }
  const flow = readClaims(req, stateName, secret);
  setCookie(headers, stateName, "", 0);
  const code = url.searchParams.get("code");
  if (!flow || !code || flow.state !== url.searchParams.get("state")) {
    return result(400, "Sign-in expired or was cancelled. Start again from the runner passport.", headers);
  }
  try {
    const token = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST", headers: { Accept: "application/json" }, cache: "no-store", redirect: "error",
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET,
        redirect_uri: redirect, code, code_verifier: flow.verifier }),
      signal: AbortSignal.timeout(10000),
    });
    const data = token.ok ? await token.json() : {};
    if (!data.access_token) return result(401, "GitHub could not confirm the sign-in. Please try again.", headers);
    const options = {
      headers: { Authorization: "Bearer " + data.access_token, Accept: "application/vnd.github+json", "User-Agent": "WorldEndurance" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
    };
    const [user, emails] = await Promise.all([
      fetch("https://api.github.com/user", options), fetch("https://api.github.com/user/emails?per_page=100", options),
    ]);
    if (!user.ok || !emails.ok) return result(502, "GitHub could not verify your account. Try again shortly.", headers);
    const { id } = await user.json();
    const primary = (await emails.json()).find(/* Select GitHub's verified primary email. */ (row) => row.primary && row.verified);
    if (!Number.isSafeInteger(id) || id < 1 || !primary?.email) {
      return result(403, "Verify your primary email in GitHub, then sign in again.", headers);
    }
    const identity = { origin: url.origin, id: "github:" + id, email: primary.email };
    setCookie(headers, sessionName, encode(secret, sessionName, identity, sessionSeconds), sessionSeconds);
    headers.set("Location", destination(flow.to));
    return result(303, null, headers);
  } catch {
    return result(502, "GitHub sign-in is temporarily unavailable. Please try again.", headers);
  }
}
