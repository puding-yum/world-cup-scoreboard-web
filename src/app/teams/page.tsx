"use client";

import { useState } from "react";
import Link from "next/link";
import Flag from "@/components/Flag";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { useResource } from "@/lib/useResource";
import type { TeamDetailResponse } from "@/lib/types";

export default function TeamsPage() {
  const { data, error, loading } =
    useResource<TeamDetailResponse[]>("/teams/detail");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  return (
    <main>
      <h1 className="mb-6 text-[26px] font-extrabold">TEAMS</h1>

      {data.length === 0 ? (
        <EmptyState label="NO TEAMS YET" />
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((team) => {
            const isOpen = expanded.has(team.id);

            return (
              <div key={team.id} className="panel border-line-soft">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggle(team.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(team.id);
                    }
                  }}
                  className="flex cursor-pointer items-center gap-3 px-[18px] py-[14px] transition-colors hover:bg-accent/5"
                >
                  <Flag
                    src={team.flagUrl}
                    alt={team.name}
                    width={36}
                    height={24}
                  />
                  <Link
                    href={`/teams/${team.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-base font-bold transition-colors hover:text-accent"
                  >
                    {team.name}
                  </Link>
                  <span className="flex-1 font-mono text-xs text-ink-faint">
                    {team.regionMatchCode}
                  </span>
                  <span className="text-ink-faint">{isOpen ? "▾" : "▸"}</span>
                </div>

                {isOpen && (
                  <div className="border-t border-line-soft px-[18px] pt-0.5 pb-[14px]">
                    {team.players.length === 0 ? (
                      <p className="py-3 font-mono text-[11px] text-ink-faint">
                        NO PLAYERS REGISTERED
                      </p>
                    ) : (
                      team.players.map((player) => (
                        <Link
                          key={player.id}
                          href={`/players/${player.id}`}
                          className="flex items-center gap-3 py-2 transition-colors hover:text-accent"
                        >
                          <span className="w-[30px] shrink-0 font-mono text-xs text-ink-faint">
                            #{player.jerseyNumber ?? "–"}
                          </span>
                          <span className="flex-1 truncate text-sm font-medium">
                            {player.name}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-ink-faint">
                            {player.position ?? ""}
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
