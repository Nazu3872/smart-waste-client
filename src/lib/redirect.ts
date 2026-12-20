import { ROLE_HOME } from "./constants";
import type { Role } from "./types";

/** Public post-login destinations that any signed-in role may return to. */
const SHARED_REDIRECTS = ["/live-chat"];

/**
 * Keeps a post-login redirect on the app and inside the user's own area
 * (or a shared page open to every role, such as Live Chat).
 */
export function safeRoleRedirect(redirect: string | null | undefined, role: Role): string {
  const home = ROLE_HOME[role] || "/dashboard";
  if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//")) return home;
  if (/^\/(login|register|api|auth)(\/|$|\?)/.test(redirect)) return home;
  const pathOnly = redirect.split(/[?#]/)[0];
  if (SHARED_REDIRECTS.some((p) => pathOnly === p || pathOnly.startsWith(`${p}/`))) return redirect;
  const prefix = role === "customer" ? "/dashboard" : role === "operator" ? "/operator" : "/admin";
  return redirect === prefix || redirect.startsWith(`${prefix}/`) ? redirect : home;
}

/** Builds a safe callback path for OAuth so the return destination survives the Google flow. */
export function oauthCallback(redirect: string | null | undefined): string {
  if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//")) return "/auth/continue";
  if (/^\/(login|register|api|auth)(\/|$|\?)/.test(redirect)) return "/auth/continue";
  return `/auth/continue?redirect=${encodeURIComponent(redirect)}`;
}
