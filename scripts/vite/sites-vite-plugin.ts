/* Adapt Vite output and local development behavior for the site runtime. */
// Vendored from @openai/sites-vite-plugin 0.2.0 (openai/sites#9).
// See sites-vite-plugin.LICENSE for the upstream MIT license.
import { cp, mkdir, rm } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { resolve } from "node:path";
import type { Plugin } from "vite";

/** Configure hosted build packaging and portable preview identity handling. */
export function sites({ portable }: { portable: boolean }): Plugin {
  let root = process.cwd();
  let command: "build" | "serve" = "build";

  return {
    name: "sites",
    /** Remember the resolved project path and Vite command. */
    configResolved(config) {
      root = config.root;
      command = config.command;
    },
    /** Install identity-header stripping on portable preview requests. */
    configureServer(server) {
      if (!portable) return;
      // A browser cannot assert a hosted visitor identity in local preview.
      server.middlewares.use(/* Remove untrusted hosted identity headers before processing a local request. */ (request, _response, next) => {
        for (const name of Object.keys(request.headers)) {
          if (name.startsWith("oai-authenticated-user-")) {
            removeHeader(request, name);
          }
        }
        next();
      });
    },
    /** Package the hosting manifest and ordered database migrations with the build. */
    async closeBundle() {
      if (command !== "build") return;

      const outputDirectory = resolve(root, "dist", ".openai");
      const hostingConfig = resolve(root, ".openai", "hosting.json");

      await rm(outputDirectory, { recursive: true, force: true });
      await mkdir(outputDirectory, { recursive: true });

      await cp(resolve(root, "drizzle"), resolve(outputDirectory, "drizzle"), { recursive: true });
      await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
    },
  };
}

/** Remove an identity header from both normalized and raw HTTP header lists. */
export function removeHeader(request: IncomingMessage, name: string): void {
  delete request.headers[name];
  for (let index = request.rawHeaders.length - 2; index >= 0; index -= 2) {
    if (request.rawHeaders[index]?.toLowerCase() === name) {
      request.rawHeaders.splice(index, 2);
    }
  }
}
