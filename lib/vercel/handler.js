/* Adapt Vercel Node.js requests to the shared race service using PostgreSQL and signed sessions. */
import { serve } from "../world/service";
import { authenticatedRequest, handleAuth, withAuthHeaders } from "./auth";
import { allowsSourceBatch, cronRequest } from "./cron";
import { withoutDatabase } from "./storage-response";
import { getDatabase } from "./database";

/** Handle authentication and scheduled requests before dispatching an API call with trusted bindings. */
export async function handleVercel(req, path) {
  const storageConfigured = Boolean(process.env.POSTGRES_URL || process.env.DATABASE_URL);
  // An email session is useful only when the passport can load and save its data.
  if (!storageConfigured && ["auth/status", "auth/code", "auth/verify"].includes(path)) {
    const checking = path === "auth/status" && req.method === "GET";
    return Response.json(checking ? { ready: false } : { error: "not_ready" }, {
      status: checking ? 200 : 503, headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (path.startsWith("auth/")) return handleAuth(req, path, process.env);
  if (path === "cron/source-checks") {
    const converted = cronRequest(req);
    if (converted instanceof Response) return converted;
    req = converted;
    path = "source-checks";
  }
  if (path === "source-checks" && !allowsSourceBatch(req)) {
    return Response.json({ error: "Authorized source check required." }, { status: 401 });
  }
  const authHeaders = new Headers();
  const trusted = await authenticatedRequest(req, process.env, authHeaders);
  if (!storageConfigured) {
    return withAuthHeaders(await withoutDatabase(trusted, path), authHeaders);
  }
  let db;
  try {
    db = await getDatabase();
  } catch {
    return withAuthHeaders(Response.json({ error: "The race database is unavailable." }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    }), authHeaders);
  }
  return withAuthHeaders(await serve(trusted, { ...process.env, DB: db }, path), authHeaders);
}

export { handleVercel as handleRace };
