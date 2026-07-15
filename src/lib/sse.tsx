"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { API_BASE } from "./api";
import type { MatchEvent } from "./types";

/** Every write event the backend broadcasts (see stream/MatchEvent.java). */
const EVENT_TYPES = [
  "goal.added",
  "goal.removed",
  "card.added",
  "card.removed",
  "penalty.added",
  "penalty.removed",
  "status.changed",
];

interface SseState {
  connected: boolean;
  /** Bumped on every event; pages watch it to know their data went stale. */
  revision: number;
  /** Per-match counters, so a match page only refetches for its own events. */
  matchRevisions: Readonly<Record<number, number>>;
}

const INITIAL: SseState = { connected: false, revision: 0, matchRevisions: {} };

const SseContext = createContext<SseState>(INITIAL);

/** One EventSource for the whole app; pages react to it via useSseRevision. */
export function SseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SseState>(INITIAL);

  useEffect(() => {
    const source = new EventSource(`${API_BASE}/stream`);

    const onEvent = (e: MessageEvent<string>) => {
      let event: MatchEvent;
      try {
        event = JSON.parse(e.data) as MatchEvent;
      } catch {
        return; // Ignore a malformed payload rather than tearing down the stream.
      }

      setState((prev) => ({
        ...prev,
        revision: prev.revision + 1,
        matchRevisions: {
          ...prev.matchRevisions,
          [event.matchId]: (prev.matchRevisions[event.matchId] ?? 0) + 1,
        },
      }));
    };

    source.addEventListener("connected", () =>
      setState((prev) => ({ ...prev, connected: true })),
    );
    for (const type of EVENT_TYPES) {
      source.addEventListener(type, onEvent as EventListener);
    }
    // EventSource reconnects on its own; just reflect the drop in the UI.
    source.onerror = () => setState((prev) => ({ ...prev, connected: false }));

    return () => source.close();
  }, []);

  return <SseContext.Provider value={state}>{children}</SseContext.Provider>;
}

export function useSse(): SseState {
  return useContext(SseContext);
}

/**
 * A counter that increments whenever live data a page cares about changes. Pass
 * it to useResource as the revision to refetch on SSE events. `matchId` narrows
 * to a single match; omit it to react to any match's events.
 */
export function useSseRevision(matchId?: number): number {
  const { revision, matchRevisions } = useSse();
  if (matchId == null) return revision;
  return matchRevisions[matchId] ?? 0;
}
