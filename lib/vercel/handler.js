/* Adapt Vercel Node.js requests to the shared race service using PostgreSQL and signed sessions. */
import { serve } from "../world/service";
import { authenticatedRequest, handleAuth } from "./auth";
import { allowsSourceBatch, cronRequest } from "./cron";
import { getDatabase } from "./database";

/** Handle authentication and scheduled requests before dispatching an API call with trusted bindings. */
export async function handleVercel(req, path) {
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
  const trusted = await authenticatedRequest(req, process.env);
  let db;
  try {
    db = await getDatabase();
  } catch {
    return Response.json({ error: "The race database is unavailable." }, {
      status: 503, headers: { "Cache-Control": "no-store" },
    });
  }
  return serve(trusted, { ...process.env, DB: db }, path);
}

export { handleVercel as handleRace };
