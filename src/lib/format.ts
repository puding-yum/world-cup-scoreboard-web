import type { MatchSummaryResponse, MatchTeamScoreResponse } from "./types";

/** Backend sends UTC; every display below renders in the viewer's local zone. */

export function formatDate(iso: string | null): string {
  if (!iso) return "TBD";
  return new Date(iso)
    .toLocaleString(undefined, { month: "short", day: "numeric" })
    .toUpperCase();
}

export function formatTime(iso: string | null): string {
  if (!iso) return "--:--";
  return new Date(iso).toLocaleString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** "JUL 13 · 20:00" — the dot separator the design uses everywhere. */
export function formatDateTime(iso: string | null): string {
  if (!iso) return "TBD";
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

const ROUND_BY_PREFIX: Record<string, string> = {
  F: "FINAL",
  SF: "SEMI-FINAL",
  QF: "QUARTER-FINAL",
  R16: "ROUND OF 16",
  R32: "ROUND OF 32",
};

/** "QF1" -> "QUARTER-FINAL". Longest prefix wins so SF beats F. */
export function roundName(bracketPosition: string | null): string | null {
  if (!bracketPosition) return null;
  const key = Object.keys(ROUND_BY_PREFIX)
    .filter((p) => bracketPosition.toUpperCase().startsWith(p))
    .sort((a, b) => b.length - a.length)[0];
  return key ? ROUND_BY_PREFIX[key] : null;
}

/** The round a bracket position feeds into — used to label TBD cells ("Winner QF1"). */
export function nextRoundName(bracketPosition: string | null): string | null {
  const round = roundName(bracketPosition);
  switch (round) {
    case "ROUND OF 32":
      return "ROUND OF 16";
    case "ROUND OF 16":
      return "QUARTER-FINAL";
    case "QUARTER-FINAL":
      return "SEMI-FINAL";
    case "SEMI-FINAL":
      return "FINAL";
    default:
      return null;
  }
}

const POSITION_NAMES: Record<string, string> = {
  GK: "GOALKEEPER",
  DF: "DEFENDER",
  MF: "MIDFIELDER",
  FW: "FORWARD",
};

export function positionName(position: string | null): string {
  if (!position) return "—";
  return POSITION_NAMES[position.toUpperCase()] ?? position.toUpperCase();
}

/** A shootout only exists when the backend filled in penaltyScore for both teams. */
export function hasPenaltyScores(teams: MatchTeamScoreResponse[]): boolean {
  return teams.some((t) => t.penaltyScore != null);
}

/**
 * Winner of an ended match: higher score, then higher shootout total.
 * Match detail carries an authoritative winnerTeamId; summaries (bracket, rows)
 * don't, so they derive it the same way the backend does.
 */
export function winnerTeamId(match: MatchSummaryResponse): number | null {
  if (match.status !== "ended" || match.teams.length < 2) return null;
  const [a, b] = match.teams;
  if (a.score !== b.score) return a.score > b.score ? a.teamId : b.teamId;
  const pa = a.penaltyScore ?? 0;
  const pb = b.penaltyScore ?? 0;
  if (pa !== pb) return pa > pb ? a.teamId : b.teamId;
  return null;
}

/** "FT" or "FT · 4–2 PENS" for an ended match. */
export function fullTimeLabel(match: MatchSummaryResponse): string {
  if (!hasPenaltyScores(match.teams) || match.teams.length < 2) return "FT";
  const [a, b] = match.teams;
  return `FT · ${a.penaltyScore ?? 0}–${b.penaltyScore ?? 0} PENS`;
}
