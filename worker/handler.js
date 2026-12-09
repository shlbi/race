/* Supply the race service with the trusted environment of its Cloudflare Worker. */
import { env } from "cloudflare:workers";
import { serve } from "../lib/world/service";

/** Forward the request with the Worker database, verified identity and server settings. */
export function handleRace(req, path) {
  return serve(req, env, path);
}
