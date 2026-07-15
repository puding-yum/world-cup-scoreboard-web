"use client";

import Link from "next/link";
import Flag from "@/components/Flag";
import Hero from "@/components/Hero";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { formatDate, formatDateTime } from "@/lib/format";
import { useSseRevision } from "@/lib/sse";
import { useResources } from "@/lib/useResource";
import type { MatchSummaryResponse, TeamResponse } from "@/lib/types";

type HomeData = [
  MatchSummaryResponse[], // ongoing
  MatchSummaryResponse | null, // next
  MatchSummaryResponse | null, // prev
  TeamResponse[], // teams
];

const PATHS = [
  "/matches/ongoing",
  "/matches/next",
  "/matches/prev",
  "/teams",
] as const;

export default function HomePage() {
  const revision = useSseRevision();
  const { data, error, loading } = useResources<HomeData>(PATHS, revision);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const [ongoing, next, prev, teams] = data;
  // The hero is only for a match actually in progress; otherwise just say so and
  // let the up-next / last-result cards below carry the story.
  const live = ongoing[0] ?? null;

  return (
    <main className="flex flex-col gap-[38px]">
      {live ? (
        <Hero match={live} />
      ) : (
        <EmptyState label="NO MATCH IN PROGRESS RIGHT NOW" />
      )}

      {(next || prev) && (
        <div className="flex flex-wrap gap-4">
          {next && (
            <SmallMatchCard
              match={next}
              label="UP NEXT"
              when={formatDateTime(next.matchDate)}
            />
          )}
          {prev && (
            <SmallMatchCard
              match={prev}
              label="LAST RESULT"
              when={formatDate(prev.matchDate)}
            />
          )}
        </div>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-extrabold">TEAMS</h2>
          <span className="font-mono text-xs text-ink-faint">
            {teams.length} IN THE KNOCKOUTS
          </span>
        </div>

        {teams.length === 0 ? (
          <EmptyState label="NO TEAMS YET" />
        ) : (
          // Fixed 4-up on a phone; auto-fill takes over once there is room.
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(116px,1fr))] sm:gap-[10px]">
            {teams.map((team) => (
              <Link
                key={team.id}
                href={`/teams/${team.id}`}
                className="hoverable flex flex-col items-center rounded-[12px] border border-line-soft bg-panel px-1.5 pt-4 pb-[13px] transition-transform hover:-translate-y-0.5 sm:px-[10px]"
              >
                <Flag
                  src={team.flagUrl}
                  alt={team.name}
                  width={46}
                  height={30}
                />
                <div className="mt-[10px] text-[13px] font-bold tracking-[1px]">
                  {team.regionMatchCode}
                </div>
                <div className="text-[11px] text-ink-muted">{team.name}</div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function SmallMatchCard({
  match,
  label,
  when,
}: {
  match: MatchSummaryResponse;
  label: string;
  when: string;
}) {
  const [home, away] = match.teams;
  const ended = match.status === "ended";

  // "UP NEXT · SF1 · JUL 15 · 02:00" — bracket position sits before the date.
  const eyebrow = [label, match.bracketPosition, when].filter(Boolean).join(" · ");

  return (
    <Link
      href={`/matches/${match.id}`}
      className="hoverable min-w-[280px] flex-1 rounded-[14px] border border-line bg-panel px-5 py-[18px] text-center"
    >
      <div className="eyebrow">{eyebrow}</div>

      {/* Mirrored: name · flag · score/vs · flag · name */}
      <div className="mt-3 flex items-center justify-center gap-2">
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          <span className="truncate text-[17px] font-bold">
            <span className="sm:hidden">{home?.regionMatchCode ?? "TBD"}</span>
            <span className="hidden sm:inline">{home?.name ?? "TBD"}</span>
          </span>
          <Flag
            src={home?.flagUrl ?? null}
            alt={home?.name ?? ""}
            width={30}
            height={20}
          />
        </div>

        <span
          className={`shrink-0 px-1 text-[17px] font-bold ${ended ? "" : "text-ink-faint"}`}
        >
          {ended ? `${home?.score ?? 0}–${away?.score ?? 0}` : "vs"}
        </span>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Flag
            src={away?.flagUrl ?? null}
            alt={away?.name ?? ""}
            width={30}
            height={20}
          />
          <span className="truncate text-[17px] font-bold">
            <span className="sm:hidden">{away?.regionMatchCode ?? "TBD"}</span>
            <span className="hidden sm:inline">{away?.name ?? "TBD"}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
