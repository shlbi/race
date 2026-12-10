/* Serve the published catalog and public API contract during initial database setup. */
import races from "../world/catalog.json";
import { uidFrom } from "../world/db";
import { serve } from "../world/service";

/** Allow only reads that have complete results without access to runner or organizer records. */
export async function withoutDatabase(req, path) {
  const headers = { "Cache-Control": "private, no-store" };
  if (req.method === "GET") {
    if (path === "catalog") {
      return Response.json({ races, mode: "snapshot" }, { headers });
    }
    if (path === "partner/v1/openapi.json" || (path === "me" && !uidFrom(req))) {
      return serve(req, {}, path);
    }
  }
  return Response.json({
    code: "FEATURE_NOT_READY",
    error: "This feature isn’t ready yet. You can still browse the race calendar.",
  }, { status: 503, headers });
}
