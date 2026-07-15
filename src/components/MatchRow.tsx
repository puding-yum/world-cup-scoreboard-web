import Link from "next/link";
import Flag from "./Flag";
import { formatDateTime, fullTimeLabel } from "@/lib/format";
import type { MatchSummaryResponse } from "@/lib/types";

/**
 * One match as a card. Shared by the Schedule page and the upcoming/previous
 * lists on Team Detail.
 *
 * Two stacked lines: the matchup on top, then the kick-off (or result) below.
 * Cramming the date into the narrow middle column alongside the score left the
 * team names about 20px of room, which truncated even a 3-letter code.
 */
export default function MatchRow({ match }: { match: MatchSummaryResponse }) {
  const [home, away] = match.teams;
  const ongoing = match.status === "ongoing";
  const ended = match.status === "ended";
  const playable = match.teams.length >= 2;

  const body = (
    <>
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {/* A phone cannot fit "Bosnia and Herzegovina" beside a score. */}
          <span className="truncate text-right text-sm font-semibold">
            <span className="sm:hidden">{home?.regionMatchCode ?? "TBD"}</span>
            <span className="hidden sm:inline">{home?.name ?? "TBD"}</span>
          </span>
          <Flag src={home?.flagUrl ?? null} alt="" width={26} height={17} />
        </div>

        <div
          className={`shrink-0 text-center font-score text-[20px] leading-none font-bold ${
            ongoing ? "text-accent" : ""
          }`}
        >
          {playable && (ongoing || ended) ? (
            <>
              {home.score}
              <span className="px-1.5 text-dash">–</span>
              {away.score}
            </>
          ) : (
            <span className="px-1.5 text-vs">vs</span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Flag src={away?.flagUrl ?? null} alt="" width={26} height={17} />
          <span className="truncate text-sm font-semibold">
            <span className="sm:hidden">{away?.regionMatchCode ?? "TBD"}</span>
            <span className="hidden sm:inline">{away?.name ?? "TBD"}</span>
          </span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-2 font-mono text-[10px] tracking-[1px] text-ink-faint">
        {match.bracketPosition && (
          <>
            <span>{match.bracketPosition}</span>
            <span className="text-dash">·</span>
          </>
        )}
        {ongoing ? (
          <span className="flex items-center gap-1.5 text-accent">
            <span className="live-dot" />
            LIVE
          </span>
        ) : ended ? (
          <span>{fullTimeLabel(match)}</span>
        ) : (
          <span>{formatDateTime(match.matchDate)}</span>
        )}
      </div>
    </>
  );

  const className = [
    "block rounded-[12px] border px-3 py-3 sm:px-4",
    ongoing
      ? "border-accent/55 bg-[linear-gradient(160deg,#152619,#101911)]"
      : "border-line-soft bg-panel",
    ended ? "opacity-85" : "",
    playable ? "hoverable" : "",
  ].join(" ");

  // TBD rows (winner not yet known) are not navigable.
  if (!playable) return <div className={className}>{body}</div>;

  return (
    <Link href={`/matches/${match.id}`} className={className}>
      {body}
    </Link>
  );
}
