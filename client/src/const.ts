export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Generate login URL at runtime so redirect URI reflects the current origin.
export const getLoginUrl = (returnPath?: string) => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;

  // If the OAuth portal isn't configured (e.g. mid-migration off Manus), don't
  // build an invalid URL — `new URL("undefined/app-auth")` throws, and because
  // this runs eagerly as a useAuth default param it crashes the whole app on
  // render. Fall back to a no-op target so the site renders; sign-in stays inert
  // until VITE_OAUTH_PORTAL_URL / VITE_APP_ID are configured.
  if (!oauthPortalUrl) {
    return "/";
  }

  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(JSON.stringify({ redirectUri, returnPath: returnPath ?? "/" }));

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId ?? "");
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  return url.toString();
};
