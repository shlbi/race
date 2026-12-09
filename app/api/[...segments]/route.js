/* Dispatch API requests to the backend selected by the deployment framework. */
import { handleRace } from "#race-runtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

/** Forward the catch-all route to the selected host's identity and database adapter. */
async function handle(req, ctx) {
  const { segments } = await ctx.params;
  return handleRace(req, segments.join("/"));
}

export const GET = handle;
export const POST = handle;
