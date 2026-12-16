import type { AuthSession } from "../types";
import { STORAGE_KEYS } from "./db/storage";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") || "";

let accessTokenMemory: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setAuthTokenAndSession(
  accessToken: string | null,
  user: AuthSession | null
): void {
  accessTokenMemory = accessToken;
  try {
    if (typeof window !== "undefined") {
      if (user) {
        window.localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export async function refreshAuthSession(): Promise<AuthSession | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: "POST",
          credentials: "include"
        });
        if (!res.ok) {
          setAuthTokenAndSession(null, null);
          return null;
        }
        const data = (await res.json()) as { user: AuthSession; accessToken: string };
        setAuthTokenAndSession(data.accessToken, data.user);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  const token = await refreshPromise;
  if (!token) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function parseErrorMessage(response: Response): Promise<{ message: string; code?: string }> {
  try {
    const body = (await response.json()) as { error?: string; message?: string; code?: string };
    return {
      message: body.error || body.message || `Request failed (${response.status})`,
      code: body.code
    };
  } catch {
    return { message: `Request failed (${response.status})` };
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: rawHeaders, ...rest } = init;
  const headers = new Headers(rawHeaders);
  if (!headers.has("Content-Type") && rest.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    if (!accessTokenMemory) {
      await refreshAuthSession();
    }
    if (accessTokenMemory) {
      headers.set("Authorization", `Bearer ${accessTokenMemory}`);
    }
  }

  let response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
    credentials: "include"
  });

  if (auth && response.status === 401) {
    const refreshed = await refreshAuthSession();
    if (refreshed && accessTokenMemory) {
      headers.set("Authorization", `Bearer ${accessTokenMemory}`);
      response = await fetch(`${API_BASE}${path}`, {
        ...rest,
        headers,
        credentials: "include"
      });
    }
  }

  if (!response.ok) {
    const errInfo = await parseErrorMessage(response);
    throw new ApiError(response.status, errInfo.message, errInfo.code);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
