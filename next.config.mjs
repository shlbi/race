/* Configure the native Next.js build and runner sign-in controls for Vercel. */
// Vinext also reads this file during a Sites build. Only native Next serves Supabase sign-in.
const native = process.env.VERCEL === "1" || process.env.npm_lifecycle_event?.endsWith(":vercel");
const config = {
  // Serve Cinema before the old Next page handlers while preserving APIs, assets and staff access.
  async rewrites() {
    const destination = "/cinema-v2.html";
    return { beforeFiles: [
      { source: "/", destination },
      { source: "/:page((?!api(?:/|$)|_next/|cinema-v2/|(?:(?:en|zh)/)?admin(?:/|$)|[^/]+[.][^/]+$).+)", destination },
    ] };
  },
  env: { NEXT_PUBLIC_RACE_AUTH_PROVIDER: native ? "supabase" : "sites" },
};

export default config;
