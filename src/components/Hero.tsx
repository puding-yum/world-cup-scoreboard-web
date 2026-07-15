import Link from "next/link";
import Flag from "./Flag";
import { formatDateTime, nextRoundName, roundName, winnerTeamId } from "@/lib/format";
import type { MatchSummaryResponse } from "@/lib/types";

/**
 * The headline match on Home. Serves all three statuses: a live match, else the
 * next kick-off, else the last result.
 */
export default function Hero({ match }: { match: MatchSummaryResponse }) {
  const [home, away] = match.teams;
  const ongoing = match.status === "ongoing";
  const ended = match.status === "ended";

  const shell = ongoing
    ? "hero"
    : ended
      ? "rounded-[18px] border border-gold/35 bg-panel"
      : "rounded-[18px] border border-line bg-panel";

  const winnerId = winnerTeamId(match);
  const winner = match.teams.find((t) => t.teamId === winnerId);
  const advanceTo = nextRoundName(match.bracketPosition);

  return (
    <Link
      href={`/matches/${match.id}`}
      className={`hoverable block px-[30px] pt-[34px] pb-7 text-center ${shell}`}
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
          NEXT KICK-OFF · {formatDateTime(match.matchDate)}
        </span>
      )}

      {/* Teams stay side by side on a phone; the score shrinks instead, which is
          what keeps the row from wrapping into an odd "team + score / team" split. */}
      <div className="mt-6 flex items-center justify-center gap-x-3 sm:gap-x-[38px]">
        <TeamSide team={home} />

        {ongoing || ended ? (
          <div className="font-score text-[52px] leading-[0.85] font-bold tracking-[2px] sm:text-[92px]">
            {home?.score ?? 0}
            <span className="px-2 text-dash sm:px-4">–</span>
            {away?.score ?? 0}
          </div>
        ) : (
          <div className="font-score text-[40px] leading-none font-bold text-vs sm:text-[64px]">
            VS
          </div>
        )}

        <TeamSide team={away} />
      </div>

      <div
        className={`mt-6 font-mono text-xs font-medium tracking-[2px] ${
          ended && winner ? "text-gold" : "text-ink-faint"
        }`}
      >
        {ended && winner && advanceTo
          ? `${winner.name.toUpperCase()} ADVANCE TO THE ${advanceTo}`
          : [
              roundName(match.bracketPosition),
              match.matchCode?.toUpperCase(),
              ongoing ? "TAP FOR TIMELINE" : null,
            ]
              .filter(Boolean)
              .join(" · ")}
      </div>
    </Link>
  );
}

function TeamSide({ team }: { team: MatchSummaryResponse["teams"][number] | undefined }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Flag src={team?.flagUrl ?? null} alt={team?.name ?? ""} width={66} height={44} />
      <div className="text-[17px] font-bold">{team?.name ?? "TBD"}</div>
    </div>
  );
}
