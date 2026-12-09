/* Run npm installation with the project tool environment. */
import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  fstatSync,
  ftruncateSync,
  openSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { constants as osConstants } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const MAX_PACKAGES = 100_000;

// npm reports tarball cache reads separately from registry metadata requests.
// Count unique installed tarball URLs, not image seeds or network bytes. Require
// complete coverage of npm's installed lock so older/partial logs stay unknown.
export class NpmCacheProgress {
  entries = new Map();
  invalid = false;

  /** Initialize registry-aware bookkeeping for npm's observed fetches. */
  constructor(registry) {
    try {
      const value = new URL(registry);
      if (["http:", "https:"].includes(value.protocol)) this.registry = value;
    } catch {}
  }

  /** Track resolved package URLs reported by the installer. */
  accept(line) {
    const match = line.match(
      /^npm http (?:cache |fetch GET 200 )(\S+) \d+ms(?: attempt #\d+)? \(cache (hit|miss|revalidated|updated|skip)\)$/,
    );
    if (!match) return;
    const [, spec, status] = match;
    // Pacote's direct content-cache log uses name@URL; HTTP cache logs use URL.
    const url = spec.replace(/^(?:@[^/]+\/)?[^@/]+@(?=https?:\/\/)/, "");
    if (
      url.length > 4096 ||
      (this.entries.size >= MAX_PACKAGES && !this.entries.has(url))
    ) {
      this.invalid = true;
      return;
    }
    const downloaded = !["hit", "revalidated"].includes(status);
    this.entries.set(url, downloaded || this.entries.get(url) === true);
  }

  /** Compare observed packages with the lockfile before reporting install counts. */
  counts(lock) {
    if (this.invalid || lock?.lockfileVersion !== 3 || !lock.packages)
      return {};
    const urls = new Set(
      Object.values(lock.packages)
        .map(/* Extract the locked package tarball URL. */ (pkg) => pkg?.resolved)
        .filter(/* Consider only downloadable HTTP and HTTPS entries. */ (url) => typeof url === "string" && /^https?:\/\//.test(url)),
    );
    if (!urls.size || urls.size > MAX_PACKAGES) return {};
    const observed = new Set();
    let downloaded = 0;
    for (const url of urls) {
      let candidates = [url];
      if (this.registry) {
        const locked = new URL(url);
        if (locked.hostname === "registry.npmjs.org") {
          // Match npm/pacote's host rewrite and registry-fetch's path prefix
          // using npm's effective configuration, never an arbitrary suffix.
          candidates = [
            ...new Set([
              url,
              new URL(locked.pathname, this.registry).href,
              this.registry.href.replace(/\/$/, "") +
                locked.pathname +
                locked.search,
            ]),
          ];
        }
      }
      const matches = candidates.filter(/* Find a matching observed registry URL. */ (candidate) =>
        this.entries.has(candidate),
      );
      if (
        !matches.length ||
        matches.some(/* Detect a package that was already accounted for. */ (candidate) => observed.has(candidate))
      )
        return {};
      for (const candidate of matches) observed.add(candidate);
      // A corrupt direct-cache hit followed by a mirror fetch is a download.
      if (matches.some(/* Read the recorded fetch status for this registry candidate. */ (candidate) => this.entries.get(candidate)))
        downloaded++;
    }
    return {
      packages_reused: urls.size - downloaded,
      packages_downloaded: downloaded,
    };
  }
}

/** Run npm under the checkout’s install settings and report its exit status. */
export async function runNpmInstall(command, cacheSeed = "not_applicable") {
  let descriptor;
  try {
    if (process.env.SITES_INSTALL_REPORT_PATH && constants.O_NOFOLLOW) {
      descriptor = openSync(
        process.env.SITES_INSTALL_REPORT_PATH,
        constants.O_WRONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
      );
      if (!fstatSync(descriptor).isFile()) {
        closeSync(descriptor);
        descriptor = undefined;
      }
    }
  } catch {
    if (descriptor !== undefined) {
      try {
        closeSync(descriptor);
      } catch {}
    }
    descriptor = undefined;
  }
  const env = { ...process.env };
  delete env.SITES_INSTALL_REPORT_PATH;
  const [executable, ...args] = command;
  let registry;
  const installIndex = args.indexOf("ci");
  if (descriptor !== undefined && installIndex >= 0) {
    try {
      const configured = spawnSync(
        executable,
        [...args.slice(0, installIndex), "config", "get", "registry"],
        {
          env,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
          timeout: 3000,
          maxBuffer: 4096,
        },
      );
      if (configured.status === 0) registry = configured.stdout.trim();
    } catch {}
  }
  const progress = new NpmCacheProgress(registry);
  let receivedSignal;
  const handlers = ["SIGINT", "SIGHUP", "SIGTERM"].map(/* Register a handler for each cancellation signal. */ (signal) => {
    /** Remember the first interrupt received during the install. */
    const handler = () => {
      receivedSignal ??= signal;
    };
    process.on(signal, handler);
    return [signal, handler];
  });
  let result = { code: 1, signal: null };
  try {
    const child = spawn(executable, [...args, "--loglevel=http"], {
      env,
      stdio: ["inherit", "inherit", "pipe"],
    });
    const lines = createInterface({ input: child.stderr, crlfDelay: Infinity });
    lines.on("line", /* Track npm's progress while limiting the diagnostic output. */ (line) => {
      progress.accept(line);
      // Do not add package URLs to normal helper output just for telemetry.
      if (!line.startsWith("npm http ")) process.stderr.write(`${line}\n`);
    });
    let startError;
    child.once("error", /* Record a failure to start the installer child. */ (error) => {
      startError = error;
    });
    result = await new Promise(/* Wait for the child process close event. */ (resolve) =>
      child.once("close", /* Resolve the installer result from the exit code or startup error. */ (code, signal) => {
        resolve({
          code: startError ? (startError.code === "ENOENT" ? 127 : 1) : code,
          signal,
        });
      }),
    );
    lines.close();
    if (startError) process.stderr.write("Unable to start npm.\n");
  } finally {
    for (const [signal, handler] of handlers)
      process.removeListener(signal, handler);
    result.signal ??= receivedSignal;
    try {
      let counts = {};
      if (result.code === 0 && !result.signal) {
        try {
          counts = progress.counts(
            JSON.parse(readFileSync("node_modules/.package-lock.json", "utf8")),
          );
        } catch {}
      }
      if (descriptor !== undefined) {
        ftruncateSync(descriptor, 0);
        writeFileSync(
          descriptor,
          `${JSON.stringify({
            version: 1,
            cache_seed:
              result.code === 0 && !result.signal
                ? cacheSeed
                : "decision_unavailable",
            ...counts,
          })}\n`,
        );
      }
    } catch {
      // Telemetry must not change installation behavior.
    } finally {
      if (descriptor !== undefined) {
        try {
          closeSync(descriptor);
        } catch {}
      }
    }
  }
  return result;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [cacheSeed, ...command] = process.argv.slice(2);
  const result = await runNpmInstall(command, cacheSeed);
  process.exitCode = result.signal
    ? 128 + (osConstants.signals[result.signal] ?? 0)
    : result.code ?? 1;
  if (result.signal) {
    try {
      process.kill(process.pid, result.signal);
    } catch {}
  }
}
