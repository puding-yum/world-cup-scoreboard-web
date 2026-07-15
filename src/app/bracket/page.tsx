"use client";

import Link from "next/link";
import Flag from "@/components/Flag";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { formatDateTime, fullTimeLabel, winnerTeamId } from "@/lib/format";
import { useSseRevision } from "@/lib/sse";
import { useResource } from "@/lib/useResource";
import type { MatchSummaryResponse } from "@/lib/types";

/**
 * Every column is this tall, so slot height is simply COLUMN_HEIGHT / cells.
 * Must leave the 16 round-of-32 slots room for a card (~77px) plus the status
 * line above it (~19px) plus padding — at 1440 the slots were 90px and the
 * status line got silently squashed to 1px.
 */
const COLUMN_HEIGHT = 1760;
/** Half of the gap-6 gutter between columns — how far a connector reaches. */
const CONNECTOR = 12;

/** bracket_position of the third-place play-off. */
const THIRD_PLACE = "3P";

const ROUNDS = [
  { prefix: "R32", title: "ROUND OF 32" },
  { prefix: "R16", title: "ROUND OF 16" },
  { prefix: "QF", title: "QUARTER-FINALS" },
  { prefix: "SF", title: "SEMI-FINALS" },
  { prefix: "F", title: "FINAL" },
] as const;

/**
 * Sort by the position's *last* number: "R32-1" is cell 1, not cell 32.
 * Handles QF1 < QF2 < QF10 too.
 */
function byPosition(a: MatchSummaryResponse, b: MatchSummaryResponse): number {
  const num = (m: MatchSummaryResponse) => {
    const digits = m.bracketPosition?.match(/\d+/g);
    return Number(digits?.[digits.length - 1] ?? 0);
  };
  return num(a) - num(b);
}

export default function BracketPage() {
  const revision = useSseRevision();
  const { data, error, loading } =
    useResource<MatchSummaryResponse[]>("/bracket", revision);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  // A match belongs to the longest matching prefix, so "R16" never falls into "F".
  const roundOf = (m: MatchSummaryResponse) =>
    ROUNDS.map((r) => r.prefix)
      .filter((p) => m.bracketPosition?.toUpperCase().startsWith(p))
      .sort((a, b) => b.length - a.length)[0];

  // The third-place play-off is not part of the knockout tree — it hangs off the
  // final rather than feeding anything, so it is kept out of the round columns.
  const thirdPlace = data.find((m) => m.bracketPosition === THIRD_PLACE) ?? null;

  const columns = ROUNDS.map((round) => ({
    ...round,
    matches: data
      .filter((m) => m !== thirdPlace && roundOf(m) === round.prefix)
      .sort(byPosition),
  }));

  if (columns.every((c) => c.matches.length === 0)) {
    return (
      <main>
        <Title />
        <EmptyState label="BRACKET NOT DRAWN YET" />
      </main>
    );
  }

  return (
    <main>
      <Title />
      {/* Narrow enough to fit the 1100px container without scrolling on desktop;
          still scrolls on a phone, just without the overlay bar. */}
      <div className="no-scrollbar overflow-x-auto">
        <div className="flex min-w-[1000px] gap-6">
          {columns.map((column, columnIndex) => (
            <div key={column.prefix} className="flex-1">
              <div className="mb-3 text-center font-mono text-[11px] font-semibold tracking-[2px] text-ink-faint">
                {column.title}
              </div>
              {/*
                Every column is the same height and split into N equal slots, with
                the cell centred in its slot. Cell i therefore sits at (i+0.5)/N of
                the column, so a round's cell lands exactly halfway between the two
                cells that feed it — no gaps here, or the arithmetic stops lining up.
              */}
              {/* Height comes from the constant, not a literal class — the
                  connector maths divides by it and the two must not drift. */}
              <div
                className="flex flex-col"
                style={{ height: COLUMN_HEIGHT }}
              >
                {column.matches.map((match, index) => (
                  <div
                    key={match.id}
                    className="relative flex min-h-0 flex-1 flex-col justify-center py-1"
                  >
                    {/*
                      The third-place play-off hangs under the final. It is taken
                      out of flow on purpose: in normal flow it would re-centre the
                      final's slot and destroy the SF -> F connector alignment.
                    */}
                    {column.prefix === "F" && thirdPlace && (
                      <div className="absolute inset-x-0 top-[calc(50%+70px)]">
                        <div className="mb-1 text-center font-mono text-[10px] font-semibold tracking-[2px] text-bronze">
                          THIRD PLACE
                        </div>
                        <BracketCell
                          match={thirdPlace}
                          isFinal={false}
                          isThirdPlace
                          // Fed by the losing semi-finalists, not the winners.
                          feeders={columns[columnIndex - 1]?.matches ?? []}
                          labelPrefix="Loser"
                          slotHeight={0}
                          feedsForward={false}
                          hasFeeders={false}
                          isUpperOfPair={false}
                        />
                      </div>
                    )}

                    <BracketCell
                      match={match}
                      isFinal={column.prefix === "F"}
                      // Cell i of a round is fed by cells 2i and 2i+1 of the round before.
                      feeders={[
                        columns[columnIndex - 1]?.matches[index * 2],
                        columns[columnIndex - 1]?.matches[index * 2 + 1],
                      ]}
                      // Connector geometry: cells in a column sit one slot apart,
                      // so the vertical joining two feeders is exactly one slot tall.
                      slotHeight={COLUMN_HEIGHT / column.matches.length}
                      feedsForward={columnIndex < columns.length - 1}
                      hasFeeders={columnIndex > 0}
                      isUpperOfPair={index % 2 === 0}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function Title() {
  return (
    <div className="mb-6">
      <h1 className="text-[26px] font-extrabold">KNOCKOUT BRACKET</h1>
      <p className="mt-1 font-mono text-xs text-ink-faint">
        ROUND OF 32 → FINAL · TAP ANY MATCH
      </p>
    </div>
  );
}

function BracketCell({
  match,
  isFinal,
  isThirdPlace = false,
  feeders,
  labelPrefix = "Winner",
  slotHeight,
  feedsForward,
  hasFeeders,
  isUpperOfPair,
}: {
  match: MatchSummaryResponse;
  isFinal: boolean;
  isThirdPlace?: boolean;
  feeders: (MatchSummaryResponse | undefined)[];
  labelPrefix?: string;
  slotHeight: number;
  feedsForward: boolean;
  hasFeeders: boolean;
  isUpperOfPair: boolean;
}) {
  const ongoing = match.status === "ongoing";
  const ended = match.status === "ended";
  const known = match.teams.length >= 2;
  const winnerId = winnerTeamId(match);

  // Unknown sides are labelled by the match whose winner will fill them.
  const slots = [0, 1].map((i) => {
    const team = match.teams[i];
    if (team) return { team, label: team.regionMatchCode };
    const feeder = feeders[i]?.bracketPosition;
    return { team: null, label: feeder ? `${labelPrefix} ${feeder}` : "TBD" };
  });

  // TBD cells just show the kick-off; the "Winner SFn" rows already say the
  // teams are not known yet.
  const meta = ongoing
    ? "● LIVE"
    : ended
      ? fullTimeLabel(match)
      : formatDateTime(match.matchDate);

  const className = [
    "block w-full rounded-[10px] border px-3 py-[9px]",
    ongoing
      ? "border-accent/55 bg-[linear-gradient(160deg,#152619,#101911)]"
      : isFinal
        ? "border-gold/40 bg-panel"
        : isThirdPlace
          ? "border-bronze/40 bg-panel"
          : "border-line bg-panel",
    known ? "hoverable" : "",
  ].join(" ");

  const body = (
    <>
      {slots.map((slot, i) => {
        const loser = ended && winnerId != null && slot.team?.teamId !== winnerId;
        return (
          <div
            key={i}
            className={`flex items-center gap-2 py-[3px] ${loser ? "opacity-45" : ""}`}
          >
            <Flag
              src={slot.team?.flagUrl ?? null}
              alt=""
              width={20}
              height={13}
            />
            <span
              className={`flex-1 truncate text-[13px] ${
                ended && !loser ? "font-bold" : ""
              } ${slot.team ? "" : "text-ink-faint"}`}
            >
              {slot.label}
            </span>
            {(ongoing || ended) && slot.team && (
              <span
                className={`font-score text-[15px] font-bold ${
                  ongoing ? "text-accent" : ""
                }`}
              >
                {slot.team.score}
              </span>
            )}
          </div>
        );
      })}
    </>
  );

  const card = known ? (
    <Link href={`/matches/${match.id}`} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );

  return (
    <>
      {/* Status sits above the card, not inside it. */}
      <div
        className={`mb-1 shrink-0 truncate text-center font-mono text-[10px] font-medium tracking-[1px] ${
          ongoing ? "text-accent" : "text-ink-faint"
        }`}
      >
        {meta}
      </div>

      {/*
        Connectors are positioned against the card, so they hang off its vertical
        centre. Every card in the bracket carries the same one-line status above
        it, so each is offset from its slot centre by the same amount and the
        feeder-midpoint alignment still holds.
      */}
      <div className="relative shrink-0">
        {card}

        {hasFeeders && (
          <span
            aria-hidden
            className="absolute top-1/2 bg-line"
            style={{ left: -CONNECTOR, width: CONNECTOR, height: 1 }}
          />
        )}

        {feedsForward && (
          <span
            aria-hidden
            className="absolute top-1/2 bg-line"
            style={{ right: -CONNECTOR, width: CONNECTOR, height: 1 }}
          />
        )}

        {/* One vertical per pair, drawn from the upper cell down to its sibling. */}
        {feedsForward && isUpperOfPair && (
          <span
            aria-hidden
            className="absolute top-1/2 bg-line"
            style={{ right: -CONNECTOR, width: 1, height: slotHeight }}
          />
        )}
      </div>
    </>
  );
}
