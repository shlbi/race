/* Configure the native Next.js build and runner sign-in controls for Vercel. */
// Vinext also reads this file during a Sites build. Only native Next serves Supabase sign-in.
const native = process.env.VERCEL === "1" || process.env.npm_lifecycle_event?.endsWith(":vercel");
const config = {
  env: { NEXT_PUBLIC_RACE_AUTH_PROVIDER: native ? "supabase" : "sites" },
};

export default config;
