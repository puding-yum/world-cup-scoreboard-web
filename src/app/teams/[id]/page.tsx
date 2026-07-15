"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackButton from "@/components/BackButton";
import Flag from "@/components/Flag";
import MatchRow from "@/components/MatchRow";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { useSseRevision } from "@/lib/sse";
import { useResources } from "@/lib/useResource";
import type { MatchSummaryResponse, TeamDetailResponse } from "@/lib/types";

type TeamData = [
  TeamDetailResponse,
  MatchSummaryResponse[], // upcoming
  MatchSummaryResponse[], // ended
  MatchSummaryResponse[], // ongoing
];

export default function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const teamId = Number(id);

  const revision = useSseRevision();
  // Match lists are fetched whole and filtered client-side, per spec. Ongoing is
  // fetched too so a team's in-progress match still shows under UPCOMING.
  const { data, error, loading } = useResources<TeamData>(
    [
      `/teams/${teamId}`,
      "/matches/upcoming",
      "/matches/ended",
      "/matches/ongoing",
    ],
    revision,
  );

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const [team, upcoming, ended, ongoing] = data;
  const involvesTeam = (m: MatchSummaryResponse) =>
    m.teams.some((t) => t.teamId === teamId);

  const teamUpcoming = [...ongoing, ...upcoming].filter(involvesTeam);
  const teamPrevious = ended.filter(involvesTeam);

  return (
    <main>
      <BackButton />

      <div className="mb-8 flex flex-wrap items-center gap-4">
        <Flag src={team.flagUrl} alt={team.name} width={52} height={34} />
        <h1 className="text-3xl font-extrabold uppercase">{team.name}</h1>
        <span className="font-mono text-[13px] tracking-[2px] text-ink-faint">
          {team.regionMatchCode}
        </span>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-[17px] font-extrabold">SQUAD</h2>
        {team.players.length === 0 ? (
          <EmptyState label="NO PLAYERS REGISTERED" />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2">
            {team.players.map((player) => (
              <Link
                key={player.id}
                href={`/players/${player.id}`}
                className="hoverable flex items-center gap-3 rounded-[12px] border border-line-soft bg-panel px-3 py-[10px]"
              >
                <Avatar src={player.avatarUrl} name={player.name} size={38} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">
                    {player.name}
                  </div>
                  <div className="font-mono text-[11px] text-ink-faint">
                    #{player.jerseyNumber ?? "–"} · {player.position ?? "—"}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <MatchSection
        title="UPCOMING"
        matches={teamUpcoming}
        emptyLabel="NO UPCOMING MATCHES"
      />
      <MatchSection
        title="PREVIOUS"
        matches={teamPrevious}
        emptyLabel="NO MATCHES PLAYED YET"
      />
    </main>
  );
}

const PREVIEW_COUNT = 3;

/** Shows the first 3 matches, with an inline toggle to reveal the rest. */
function MatchSection({
  title,
  matches,
  emptyLabel,
}: {
  title: string;
  matches: MatchSummaryResponse[];
  emptyLabel: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? matches : matches.slice(0, PREVIEW_COUNT);

  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[17px] font-extrabold">{title}</h2>

      {matches.length === 0 ? (
        <EmptyState label={emptyLabel} />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {visible.map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
          </div>

          {matches.length > PREVIEW_COUNT && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-3 text-[13px] font-semibold text-accent hover:underline"
            >
              {showAll
                ? "Show less ▴"
                : `Show all (${matches.length}) ▾`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
