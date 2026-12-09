/* Pass API routes and Worker bindings to the race service. */
import { env } from "cloudflare:workers";
import { serve } from "../../../lib/world/service";
export const dynamic = "force-dynamic";
/** Forward the routed request and Worker bindings to the race service. */
async function handle(req, ctx) {
  const { segments } = await ctx.params;
  return serve(req, env, segments.join("/"));
}
export const GET = handle;
export const POST = handle;
