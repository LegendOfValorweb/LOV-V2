import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { storageGet, storageSet, storageRemove } from "./safe-storage";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "";

const TOKEN_KEY = "lov_token";

export function getStoredToken(): string | null {
  return storageGet(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  storageSet(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  storageRemove(TOKEN_KEY);
}

export function getAuthHeaders(): Record<string, string> {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// A 401 on a request that carried a session means the stored token is no longer
// accepted (expired, or replaced by a login elsewhere). Clear it and let the app
// drop back to the login screen, instead of leaving every action failing silently.
function handleUnauthorized(status: number, body: string): void {
  if (status !== 401) return;
  // "Account not found" means the token belongs to an account that no longer
  // exists (deleted by an admin, or a wiped database). Without this the panel
  // keeps sending a dead token and every action fails with 401.
  if (!/invalid token|session expired|no token provided|account not found/i.test(body)) return;
  clearStoredToken();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("lov:unauthorized"));
  }
}

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    handleUnauthorized(res.status, text);
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const fullUrl = url.startsWith("/api") ? `${API_BASE_URL}${url}` : url;
  const res = await fetch(fullUrl, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...getAuthHeaders(),
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey.join("/") as string;
    const fullUrl = url.startsWith("/api") ? `${API_BASE_URL}${url}` : url;
    const res = await fetch(fullUrl, {
      credentials: "include",
      headers: { ...getAuthHeaders() },
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
