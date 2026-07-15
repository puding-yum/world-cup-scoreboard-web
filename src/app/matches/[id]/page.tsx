"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import BackButton from "@/components/BackButton";
import Flag from "@/components/Flag";
import { ErrorState, Loading } from "@/components/StatusMessage";
import { formatDateTime, nextRoundName, roundName } from "@/lib/format";
import { useSseRevision } from "@/lib/sse";
import { useResource } from "@/lib/useResource";
import type {
  MatchDetailResponse,
  MatchTeamScoreResponse,
  PenaltyKickResponse,
  TimelineEventResponse,
} from "@/lib/types";

const CARD_LABELS: Record<string, string> = {
  yellow: "Yellow card",
  red: "Red card",
  second_yellow_red: "Red card (second yellow)",
};

export default function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const matchId = Number(id);

  const revision = useSseRevision(matchId);
  const { data: match, error, loading } = useResource<MatchDetailResponse>(
    `/matches/${matchId}`,
    revision,
  );

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!match) return null;

  const [home, away] = match.teams;
  const ongoing = match.status === "ongoing";
  const ended = match.status === "ended";
  const upcoming = match.status === "upcoming";

  const winner = match.teams.find((t) => t.teamId === match.winnerTeamId);
  const advanceTo = nextRoundName(match.bracketPosition);

  const meta = [
    roundName(match.bracketPosition),
    match.bracketPosition,
    match.matchCode,
    formatDateTime(match.matchDate),
  ]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

  return (
    <main>
      <BackButton />

      <p className="mb-4 font-mono text-xs tracking-[2px] text-ink-faint">
        {meta}
      </p>

      <section
        className={`rounded-[18px] px-[30px] py-8 text-center ${
          ongoing
            ? "hero"
            : ended
              ? "border border-gold/35 bg-panel"
              : "border border-line bg-panel"
        }`}
      >
        {ongoing ? (
          <span className="pill border-accent/50 text-accent">
            <span className="live-dot" />
            LIVE
          </span>
        ) : ended ? (
          <span className="pill border-gold/50 text-gold">FULL TIME</span>
        ) : (
          <span className="pill">
            KICK-OFF · {formatDateTime(match.matchDate)}
          </span>
        )}

        {/* Side by side on a phone too — see the same note in Hero. */}
        <div className="mt-6 flex items-center justify-center gap-x-3 sm:gap-x-9">
          <TeamSide team={home} />
          <div className="font-score text-[48px] leading-[0.85] font-bold tracking-[2px] sm:text-[80px]">
            {home?.score ?? 0}
            <span className="px-2 text-dash sm:px-4">–</span>
            {away?.score ?? 0}
          </div>
          <TeamSide team={away} />
        </div>

        {ended && winner && (
          <div className="mt-6">
            <span className="pill border-gold/50 text-gold">
              🏆 {winner.name.toUpperCase()} ADVANCE
              {advanceTo ? ` TO THE ${advanceTo}` : ""}
            </span>
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-extrabold">TIMELINE</h2>
        {upcoming ? (
          <div className="empty-state">
            MATCH HASN&rsquo;T STARTED — TIMELINE WILL FILL IN LIVE
          </div>
        ) : match.timeline.length === 0 ? (
          <div className="empty-state">NO EVENTS YET</div>
        ) : (
          <div className="panel px-5 py-1">
            {match.timeline.map((event) => (
              <TimelineRow
                key={`${event.type}-${event.id}`}
                event={event}
                teams={match.teams}
              />
            ))}
          </div>
        )}
      </section>

      {match.penalties.length > 0 && (
        <Shootout penalties={match.penalties} teams={match.teams} />
      )}
    </main>
  );
}

function TeamSide({ team }: { team: MatchTeamScoreResponse | undefined }) {
  if (!team) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Flag src={null} alt="" width={58} height={38} />
        <div className="text-[17px] font-bold text-ink-faint">TBD</div>
      </div>
    );
  }

  return (
    <Link
      href={`/teams/${team.teamId}`}
      className="flex flex-col items-center gap-3 transition-opacity hover:opacity-80"
    >
      <Flag src={team.flagUrl} alt={team.name} width={58} height={38} />
      <div className="text-[17px] font-bold">{team.name}</div>
    </Link>
  );
}

/** Goals and cards already arrive merged and sorted by minute, then second. */
function TimelineRow({
  event,
  teams,
}: {
  event: TimelineEventResponse;
  teams: MatchTeamScoreResponse[];
}) {
  const team = teams.find((t) => t.teamId === event.teamId);
  const isGoal = event.type === "goal";
  const cardType = event.cardType?.toLowerCase() ?? "";
  const isYellow = cardType === "yellow";

  return (
    <div
      className="flex items-center gap-3 border-b border-line-soft py-3 last:border-b-0"
      style={{ animation: "fade-in .2s ease-out" }}
    >
      {/* A card shown after the final whistle has no minute. */}
      <span className="w-9 shrink-0 text-right font-mono text-[13px] font-semibold text-ink-faint">
        {event.minute == null ? "FT" : `${event.minute}’`}
      </span>

      {isGoal ? (
        <span className="size-[11px] shrink-0 rounded-full bg-accent" />
      ) : (
        <span
          className={`h-[14px] w-[10px] shrink-0 rounded-[2px] ${
            isYellow ? "bg-card-yellow" : "bg-card-red"
          }`}
        />
      )}

      {/* Name and label sit side by side when there is room, and stack on a phone
          so a long label like "Red card (second yellow)" stays readable. */}
      <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
        <span className="truncate text-sm font-semibold">
          {event.playerName ?? "Unknown player"}
        </span>
        <span className="truncate text-xs text-ink-muted">
          {isGoal ? "Goal" : (CARD_LABELS[cardType] ?? "Card")}
        </span>
      </div>

      <span className="shrink-0 font-mono text-xs text-ink-faint">
        {team?.regionMatchCode ?? ""}
      </span>
    </div>
  );
}

function Shootout({
  penalties,
  teams,
}: {
  penalties: PenaltyKickResponse[];
  teams: MatchTeamScoreResponse[];
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-extrabold">PENALTY SHOOTOUT</h2>
      <div className="panel px-5 py-4">
        {teams.map((team) => {
          const kicks = penalties
            .filter((p) => p.matchTeamId === team.matchTeamId)
            .sort((a, b) => (a.kickOrder ?? 0) - (b.kickOrder ?? 0));

          return (
            <div key={team.matchTeamId} className="flex items-center gap-3 py-2">
              <Flag src={team.flagUrl} alt={team.name} width={24} height={16} />
              <span className="w-12 shrink-0 font-mono text-xs text-ink-faint">
                {team.regionMatchCode}
              </span>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                {kicks.map((kick) => (
                  <span
                    key={kick.id}
                    title={`${kick.kickOrder}. ${kick.playerName ?? ""} — ${
                      kick.scored ? "scored" : "missed"
                    }`}
                    className={`size-[14px] rounded-full ${
                      kick.scored
                        ? "bg-accent"
                        : "border-[1.5px] border-card-red bg-transparent"
                    }`}
                  />
                ))}
              </div>
              <span className="font-score text-[26px] font-bold">
                {team.penaltyScore ?? kicks.filter((k) => k.scored).length}
              </span>
            </div>
          );
        })}

        <p className="mt-2 font-mono text-[11px] text-ink-faint">
          ● SCORED &nbsp; ○ MISSED · KICKS IN ORDER
        </p>
      </div>
    </section>
  );
}
