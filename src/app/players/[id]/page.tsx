"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackButton from "@/components/BackButton";
import Flag from "@/components/Flag";
import { ErrorState, Loading } from "@/components/StatusMessage";
import { positionName } from "@/lib/format";
import { useResource } from "@/lib/useResource";
import type { PlayerDetailResponse } from "@/lib/types";

export default function PlayerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: player, error, loading } = useResource<PlayerDetailResponse>(
    `/players/${id}`,
  );

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!player) return null;

  return (
    <main>
      <BackButton />

      <div className="hero mx-auto max-w-[420px] px-[30px] py-9 text-center">
        <Avatar
          src={player.avatarUrl}
          name={player.name}
          size={96}
          className="mx-auto border-2 border-line-flag"
        />

        <h1 className="mt-5 text-[26px] font-extrabold">{player.name}</h1>

        <Link
          href={`/teams/${player.teamId}`}
          className="mt-3 inline-flex items-center gap-2 text-ink-secondary transition-colors hover:text-accent"
        >
          <Flag
            src={player.teamFlagUrl}
            alt={player.teamName}
            width={28}
            height={18}
          />
          {player.teamName}
        </Link>

        <div className="mt-6 flex justify-center gap-3">
          <Chip>#{player.jerseyNumber ?? "–"}</Chip>
          <Chip>{positionName(player.position)}</Chip>
        </div>
      </div>
    </main>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-[10px] border border-line-flag px-[18px] py-[10px] font-score text-lg font-bold">
      {children}
    </span>
  );
}
