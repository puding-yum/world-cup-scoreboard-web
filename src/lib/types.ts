/** Mirrors the backend DTOs in `world-cup-api` (see common/response/BaseResponse). */

export type MatchStatus = "upcoming" | "ongoing" | "ended";

export interface ApiErrorBody {
  code: string;
  message: string;
}

export interface BaseResponse<T> {
  success: boolean;
  data: T;
  error: ApiErrorBody | null;
  timestamp: string;
}

export interface TeamResponse {
  id: number;
  name: string;
  regionMatchCode: string;
  regionFlagCode: string;
  flagUrl: string;
}

export interface PlayerResponse {
  id: number;
  name: string;
  teamId: number;
  jerseyNumber: number | null;
  position: string | null;
  avatarUrl: string;
}

export interface TeamDetailResponse extends TeamResponse {
  players: PlayerResponse[];
}

export interface PlayerDetailResponse {
  id: number;
  name: string;
  jerseyNumber: number | null;
  position: string | null;
  avatarUrl: string;
  teamId: number;
  teamName: string;
  teamFlagUrl: string;
}

export interface MatchTeamScoreResponse {
  matchTeamId: number;
  teamId: number;
  name: string;
  regionMatchCode: string;
  flagUrl: string;
  score: number;
  penaltyScore: number | null;
}

export interface MatchSummaryResponse {
  id: number;
  matchCode: string | null;
  bracketPosition: string | null;
  matchDate: string | null;
  status: MatchStatus;
  teams: MatchTeamScoreResponse[];
}

export interface TimelineEventResponse {
  id: number;
  type: "goal" | "card";
  minute: number | null;
  second: number | null;
  teamId: number;
  matchTeamId: number;
  playerName: string | null;
  cardType: string | null;
}

export interface PenaltyKickResponse {
  id: number;
  matchTeamId: number;
  teamId: number;
  kickOrder: number | null;
  scored: boolean;
  playerName: string | null;
}

export interface MatchDetailResponse extends MatchSummaryResponse {
  timeline: TimelineEventResponse[];
  hasShootout: boolean;
  penalties: PenaltyKickResponse[];
  winnerTeamId: number | null;
}

/** Raw SSE payload from `GET /stream` — not wrapped in BaseResponse. */
export interface MatchEvent {
  type: string;
  matchId: number;
  entityId: number;
}
