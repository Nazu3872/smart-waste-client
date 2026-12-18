import type { Pagination } from "./types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  errors?: unknown;

  constructor(status: number, message: string, errors?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  pagination?: Pagination;
  unreadCount?: number;
  message?: string;
}

export interface ApiOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
  signal?: AbortSignal;
}

let tokenCache: { token: string; expiresAt: number } | null = null;

function decodeExpiry(token: string): number {
  try {
    const part = token.split(".")[1];
    if (!part) return Date.now() + 60_000;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (payload.exp) return payload.exp * 1000;
  } catch {
    // ignore malformed token payloads
  }
  return Date.now() + 60_000;
}

/**
 * Gets a short-lived JWT from Better Auth (cookie-authenticated, same-origin)
 * to send to the Express API as `Authorization: Bearer <token>`.
 */
async function fetchJwt(force = false): Promise<string> {
  if (!force && tokenCache && tokenCache.expiresAt - 10_000 > Date.now()) {
    return tokenCache.token;
  }
  let res: Response;
  try {
    res = await fetch("/api/auth/token", { credentials: "include", cache: "no-store" });
  } catch {
    throw new ApiError(0, "Cannot reach the authentication service. Please check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as { token?: string } | null;
  if (!res.ok || !json?.token) {
    throw new ApiError(401, "Your session has expired. Please sign in again.");
  }
  tokenCache = { token: json.token, expiresAt: decodeExpiry(json.token) };
  return json.token;
}

export function clearApiToken() {
  tokenCache = null;
}

/** Performs an API request and returns the full JSON envelope (data + pagination + meta). */
export async function apiEnvelope<T = unknown>(path: string, options: ApiOptions = {}): Promise<ApiEnvelope<T>> {
  const { method = "GET", body, formData, auth = true, signal } = options;

  const run = async (forceToken: boolean): Promise<Response> => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (auth) headers.Authorization = `Bearer ${await fetchJwt(forceToken)}`;
    let payload: BodyInit | undefined;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    try {
      return await fetch(`${API_BASE}${path}`, { method, headers, body: payload, signal, cache: "no-store" });
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
      throw new ApiError(0, "Cannot reach the SmartWaste server. Please check your connection and try again.");
    }
  };

  let res = await run(false);
  if (res.status === 401 && auth) {
    // Token may have expired between refreshes — get a fresh one and retry once.
    clearApiToken();
    res = await run(true);
  }

  const json = (await res.json().catch(() => null)) as (ApiEnvelope<T> & { message?: string; errors?: unknown }) | null;
  if (!res.ok || !json || json.success === false) {
    const fallback =
      res.status === 401
        ? "Your session has expired. Please sign in again."
        : res.status === 403
          ? "You do not have permission to perform this action."
          : res.status === 404
            ? "The requested resource was not found."
            : `Request failed (${res.status}). Please try again.`;
    throw new ApiError(res.status, json?.message || fallback, json?.errors);
  }
  return json;
}

/** Performs an API request and returns only the `data` payload. */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const json = await apiEnvelope<T>(path, options);
  return json.data;
}

export { API_BASE };
