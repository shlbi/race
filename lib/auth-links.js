/* Choose the account flow supplied by this deployment's hosting environment. */
export const githubAuth = process.env.NEXT_PUBLIC_RACE_AUTH_PROVIDER === "github";

/** Return to the runner's current race page after authentication. */
export function signInHref(returnTo) {
  const path = githubAuth ? "/api/auth/signin" : "/signin-with-chatgpt";
  return path + "?return_to=" + encodeURIComponent(returnTo);
}
