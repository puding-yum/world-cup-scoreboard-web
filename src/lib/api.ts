import type { BaseResponse } from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Unwraps the backend's BaseResponse envelope; throws on a failed request. */
export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { signal, cache: "no-store" });

  let body: BaseResponse<T> | null = null;
  try {
    body = (await res.json()) as BaseResponse<T>;
  } catch {
    // Non-JSON body (gateway error page, empty 204) — fall through to the throw.
  }

  if (!res.ok || !body?.success) {
    throw new ApiError(
      body?.error?.message ?? `Request ke ${path} gagal (${res.status})`,
      body?.error?.code ?? null,
      res.status,
    );
  }
  return body.data;
}

/**
 * Writes. DELETE returns 204 with no body, so `T` may be void.
 * The backend broadcasts SSE on every write, which is how the public client
 * finds out — the admin pages just refetch their own data afterwards.
 */
export async function apiSend<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  payload?: unknown,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: payload === undefined ? {} : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

  const text = await res.text();
  let body: BaseResponse<T> | null = null;
  try {
    body = text ? (JSON.parse(text) as BaseResponse<T>) : null;
  } catch {
    // 204 or a non-JSON error page.
  }

  if (!res.ok) {
    throw new ApiError(
      body?.error?.message ?? `${method} ${path} gagal (${res.status})`,
      body?.error?.code ?? null,
      res.status,
    );
  }
  return body?.data as T;
}
