"use client";

import MatchRow from "@/components/MatchRow";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { useSseRevision } from "@/lib/sse";
import { useResources } from "@/lib/useResource";
import type { MatchSummaryResponse } from "@/lib/types";

type ScheduleData = [
  MatchSummaryResponse[], // ongoing
  MatchSummaryResponse[], // upcoming
  MatchSummaryResponse[], // ended
];

const PATHS = [
  "/matches/ongoing",
  "/matches/upcoming",
  "/matches/ended",
] as const;

const byDateDesc = (a: MatchSummaryResponse, b: MatchSummaryResponse) =>
  new Date(b.matchDate ?? 0).getTime() - new Date(a.matchDate ?? 0).getTime();

export default function SchedulePage() {
  const revision = useSseRevision();
  const { data, error, loading } = useResources<ScheduleData>(PATHS, revision);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const [ongoing, upcoming, ended] = data;

  return (
    <main>
      <h1 className="mb-6 text-[26px] font-extrabold">MATCHES</h1>

      <div className="flex flex-col gap-[26px]">
        {ongoing.length > 0 && (
          <Section label="● ONGOING" labelClass="text-accent">
            {ongoing.map((m) => (
              <MatchRow key={m.id} match={m} />
            ))}
          </Section>
        )}

        <Section label="UPCOMING" labelClass="text-ink-secondary">
          {upcoming.length === 0 ? (
            <EmptyState label="NO UPCOMING MATCHES" />
          ) : (
            upcoming.map((m) => <MatchRow key={m.id} match={m} />)
          )}
        </Section>

        <Section label="ENDED" labelClass="text-ink-faint">
          {ended.length === 0 ? (
            <EmptyState label="NO MATCHES PLAYED YET" />
          ) : (
            [...ended]
              .sort(byDateDesc)
              .map((m) => <MatchRow key={m.id} match={m} />)
          )}
        </Section>
      </div>
    </main>
  );
}

function Section({
  label,
  labelClass,
  children,
}: {
  label: string;
  labelClass: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2
        className={`mb-3 font-mono text-xs font-semibold tracking-[2.5px] ${labelClass}`}
      >
        {label}
      </h2>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}
