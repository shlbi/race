/* Select the runner account flow and keep its return destination on a localized race page. */
export const emailAuth = process.env.NEXT_PUBLIC_RACE_AUTH_PROVIDER === "supabase";

/** Accept a local race route and block paths that normalize outside the locale or origin. */
export function loginDestination(value) {
  if (!value || value.length > 1200 || !/^\/(en|zh)([/?#]|$)/.test(value) || /[\\\r\n]/.test(value)) return "/en";
  const url = new URL(value, "https://calendar.example");
  return /^\/(en|zh)(\/|$)/.test(url.pathname) ? url.pathname + url.search + url.hash : "/en";
}

/** Return the runner to their previous race page after verifying their email address. */
export function signInHref(returnTo) {
  const destination = loginDestination(returnTo);
  const path = emailAuth ? (destination.startsWith("/zh") ? "/zh/login" : "/en/login") : "/signin-with-chatgpt";
  return path + "?return_to=" + encodeURIComponent(destination);
}
