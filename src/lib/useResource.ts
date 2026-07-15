"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet } from "./api";

export interface Resource<T> {
  data: T | null;
  error: string | null;
  /** True only on the first load, so live refetches don't blank the screen. */
  loading: boolean;
}

/**
 * Fetches `path` on mount and again whenever `revision` changes (bump it from
 * useSseRevision to pick up live updates). Data is kept across refetches.
 */
export function useResource<T>(path: string, revision = 0): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    apiGet<T>(path, controller.signal)
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [path, revision]);

  return { data, error, loading };
}

/** Same as useResource but for several endpoints that load together. */
export function useResources<T extends readonly unknown[]>(
  paths: readonly string[],
  revision = 0,
): Resource<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Paths are stable per page; joining them keeps the effect from re-running on
  // every render just because the caller passed a fresh array literal.
  const key = paths.join("|");

  const load = useCallback(
    (signal: AbortSignal) =>
      Promise.all(key.split("|").map((p) => apiGet<unknown>(p, signal))),
    [key],
  );

  useEffect(() => {
    const controller = new AbortController();

    load(controller.signal)
      .then((results) => {
        setData(results as unknown as T);
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [load, revision]);

  return { data, error, loading };
}
