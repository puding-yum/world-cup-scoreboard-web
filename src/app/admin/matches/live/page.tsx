"use client";

import { useState } from "react";
import Flag from "@/components/Flag";
import {
  ConfirmModal,
  Field,
  Input,
  Modal,
  PILL,
  Segmented,
} from "@/components/admin/Modal";
import { EmptyState, ErrorState, Loading } from "@/components/StatusMessage";
import { apiSend } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useSseRevision } from "@/lib/sse";
import { useResource, useResources } from "@/lib/useResource";
import type {
  MatchDetailResponse,
  MatchSummaryResponse,
  MatchTeamScoreResponse,
  TeamDetailResponse,
} from "@/lib/types";

type Data = [MatchSummaryResponse[], MatchSummaryResponse[], TeamDetailResponse[]];

const CARD_LABELS: Record<string, string> = {
  yellow: "Yellow card",
  red: "Red card",
  second_yellow_red: "Red card (second yellow)",
};

type EventKind = "goal" | "card" | "penalty";

interface PendingDelete {
  type: "goals" | "cards" | "penalties";
  id: number;
  kind: EventKind;
  who: string;
  detail: string;
}

/** Only a goal and a scored penalty move a number the public is watching. */
const DELETE_WARNING: Record<EventKind, string> = {
  goal: "The scoreline will drop. Viewers see it live.",
  card: "Removed from the timeline. Score unchanged.",
  penalty: "The shootout score may change.",
};

export default function AdminLivePage() {
  const [revision, setRevision] = useState(0);
  const sse = useSseRevision();

  const { data, error, loading } = useResources<Data>(
    ["/matches/ongoing", "/matches/upcoming", "/teams/detail"],
    revision + sse,
  );

  const refresh = () => setRevision((r) => r + 1);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const [ongoing, upcoming, squads] = data;
  const live = ongoing[0] ?? null;

  return (
    <main>
      <div className="mb-6">
        <h1 className="text-[26px] font-extrabold">LIVE MATCH CONTROL</h1>
        <p className="mt-1 font-mono text-xs text-ink-faint">
          START MATCHES · RECORD EVENTS · END MATCHES
        </p>
      </div>

      {live ? (
        <LivePanel matchId={live.id} squads={squads} onChanged={refresh} />
      ) : (
        <EmptyState label="NO MATCH IS LIVE — START ONE BELOW" />
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-mono text-xs font-semibold tracking-[2.5px] text-ink-secondary">
          UPCOMING
        </h2>

        {upcoming.length === 0 ? (
          <EmptyState label="NO UPCOMING MATCHES" />
        ) : (
          <div className="flex flex-col gap-2">
            {upcoming.map((m) => (
              <UpcomingRow
                key={m.id}
                match={m}
                // Only one match may be live at a time.
                blocked={live !== null}
                onChanged={refresh}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function UpcomingRow({
  match,
  blocked,
  onChanged,
}: {
  match: MatchSummaryResponse;
  blocked: boolean;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const ready = match.teams.length >= 2;

  const start = async () => {
    setBusy(true);
    try {
      // The handoff calls this POST /matches/{id}/start; the real backend
      // drives every status change through one endpoint.
      await apiSend("PATCH", `/matches/${match.id}/status`, {
        status: "ongoing",
      });
      onChanged();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Gagal memulai match");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line-soft bg-panel px-4 py-3">
      <span className="w-[42px] shrink-0 font-mono text-[11px] text-ink-faint">
        {match.bracketPosition ?? ""}
      </span>

      {/* Mirrored around the "vs": name · flag · vs · flag · name */}
      <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
        {ready ? (
          <>
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
              <span className="truncate text-right text-sm font-semibold">
                {match.teams[0].name}
              </span>
              <Flag src={match.teams[0].flagUrl} alt="" width={24} height={16} />
            </div>

            <span className="shrink-0 px-1 font-score text-[18px] font-bold text-vs">
              vs
            </span>

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Flag src={match.teams[1].flagUrl} alt="" width={24} height={16} />
              <span className="truncate text-sm font-semibold">
                {match.teams[1].name}
              </span>
            </div>
          </>
        ) : (
          <span className="font-mono text-[11px] tracking-[1px] text-gold">
            AWAITING TEAMS
          </span>
        )}
      </div>

      <span className="shrink-0 font-mono text-[10px] tracking-[1px] text-ink-faint">
        {formatDateTime(match.matchDate)}
      </span>

      {ready && !blocked && (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className={PILL.primary}
        >
          ▶ Start
        </button>
      )}
    </div>
  );
}

function LivePanel({
  matchId,
  squads,
  onChanged,
}: {
  matchId: number;
  squads: TeamDetailResponse[];
  onChanged: () => void;
}) {
  const [revision, setRevision] = useState(0);
  const sse = useSseRevision(matchId);
  const { data: match, error, loading } = useResource<MatchDetailResponse>(
    `/matches/${matchId}`,
    revision + sse,
  );

  const [kind, setKind] = useState<EventKind | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [endError, setEndError] = useState<string | null>(null);

  const reload = () => {
    setRevision((r) => r + 1);
    onChanged();
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!match) return null;

  const [home, away] = match.teams;

  const endMatch = async () => {
    setBusy(true);
    setEndError(null);
    try {
      await apiSend("PATCH", `/matches/${matchId}/status`, { status: "ended" });
      setConfirmingEnd(false);
      reload();
    } catch (e) {
      setEndError(e instanceof Error ? e.message : "Gagal mengakhiri match");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await apiSend(
        "DELETE",
        `/matches/${matchId}/${pendingDelete.type}/${pendingDelete.id}`,
      );
      setPendingDelete(null);
      reload();
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Gagal menghapus event");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="rounded-[16px] border border-accent/50 bg-[linear-gradient(160deg,#152619,#101911)] px-[22px] py-5">
        <div className="flex flex-wrap items-center gap-4">
          {/* name · flag · score – score · flag · name, left-aligned */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="truncate text-[15px] font-bold">{home?.name}</span>
            <Flag src={home?.flagUrl ?? null} alt="" width={36} height={24} />
            <span className="shrink-0 font-score text-[30px] leading-none font-bold">
              {home?.score ?? 0}
              <span className="px-2 text-dash">–</span>
              {away?.score ?? 0}
            </span>
            <Flag src={away?.flagUrl ?? null} alt="" width={36} height={24} />
            <span className="truncate text-[15px] font-bold">{away?.name}</span>
          </div>

          <span className="font-mono text-[11px] tracking-[1px] text-ink-faint">
            {[match.bracketPosition, match.matchCode].filter(Boolean).join(" · ")}
          </span>

          <span className="pill border-accent/50 text-accent">
            <span className="live-dot" />
            LIVE
          </span>

          <button
            type="button"
            onClick={() => setConfirmingEnd(true)}
            disabled={busy}
            className={PILL.danger}
          >
            ■ End match
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-dashed border-line pt-5">
          <button
            type="button"
            onClick={() => setKind("goal")}
            className={PILL.primary}
          >
            + Goal
          </button>
          <button
            type="button"
            onClick={() => setKind("card")}
            className={PILL.warn}
          >
            + Card
          </button>
          <button
            type="button"
            onClick={() => setKind("penalty")}
            className={PILL.neutral}
          >
            + Penalty kick
          </button>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-lg font-extrabold">EVENTS</h2>

        {match.timeline.length === 0 && match.penalties.length === 0 ? (
          <EmptyState label="NO EVENTS RECORDED YET" />
        ) : (
          <div className="panel px-5 py-1">
            {match.timeline.map((e) => {
              const team = match.teams.find((t) => t.teamId === e.teamId);
              const isGoal = e.type === "goal";
              const cardType = e.cardType?.toLowerCase() ?? "";

              return (
                <div
                  key={`${e.type}-${e.id}`}
                  className="flex items-center gap-3 border-b border-line-soft py-3 last:border-b-0"
                >
                  <span className="w-9 shrink-0 text-right font-mono text-[13px] font-semibold text-ink-faint">
                    {e.minute == null ? "FT" : `${e.minute}’`}
                  </span>

                  {isGoal ? (
                    <span className="size-[11px] shrink-0 rounded-full bg-accent" />
                  ) : (
                    <span
                      className={`h-[14px] w-[10px] shrink-0 rounded-[2px] ${
                        cardType === "yellow" ? "bg-card-yellow" : "bg-card-red"
                      }`}
                    />
                  )}

                  <span className="truncate text-sm font-semibold">
                    {e.playerName ?? "Unknown player"}
                  </span>
                  <span className="flex-1 truncate text-xs text-ink-muted">
                    {isGoal ? "Goal" : (CARD_LABELS[cardType] ?? "Card")}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-ink-faint">
                    {team?.regionMatchCode ?? ""}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: isGoal ? "goals" : "cards",
                        id: e.id,
                        kind: isGoal ? "goal" : "card",
                        who: e.playerName ?? "Unknown player",
                        detail: `${e.minute == null ? "FT" : `${e.minute}'`} · ${
                          team?.regionMatchCode ?? ""
                        }`,
                      })
                    }
                    className="shrink-0 text-xs font-semibold text-card-red transition-opacity hover:opacity-70"
                  >
                    ✕ delete
                  </button>
                </div>
              );
            })}

            {match.penalties.map((p) => {
              const team = match.teams.find((t) => t.teamId === p.teamId);
              return (
                <div
                  key={`pen-${p.id}`}
                  className="flex items-center gap-3 border-b border-line-soft py-3 last:border-b-0"
                >
                  <span className="w-9 shrink-0 text-right font-mono text-[13px] font-semibold text-ink-faint">
                    #{p.kickOrder}
                  </span>
                  <span
                    className={`size-[14px] shrink-0 rounded-full ${
                      p.scored
                        ? "bg-accent"
                        : "border-[1.5px] border-card-red bg-transparent"
                    }`}
                  />
                  <span className="truncate text-sm font-semibold">
                    {p.playerName ?? "Unknown player"}
                  </span>
                  <span className="flex-1 truncate text-xs text-ink-muted">
                    Penalty kick · {p.scored ? "scored" : "missed"}
                  </span>
                  <span className="shrink-0 font-mono text-xs text-ink-faint">
                    {team?.regionMatchCode ?? ""}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDelete({
                        type: "penalties",
                        id: p.id,
                        kind: "penalty",
                        who: p.playerName ?? "Unknown player",
                        detail: `kick #${p.kickOrder} · ${
                          p.scored ? "scored" : "missed"
                        } · ${team?.regionMatchCode ?? ""}`,
                      })
                    }
                    className="shrink-0 text-xs font-semibold text-card-red transition-opacity hover:opacity-70"
                  >
                    ✕ delete
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {kind && (
        <RecordEventModal
          kind={kind}
          matchId={matchId}
          teams={match.teams}
          squads={squads}
          onClose={() => setKind(null)}
          onSaved={reload}
        />
      )}

      {confirmingEnd && (
        <ConfirmModal
          title="End match?"
          confirmLabel="End match"
          busy={busy}
          error={endError}
          onConfirm={endMatch}
          onClose={() => {
            setConfirmingEnd(false);
            setEndError(null);
          }}
          message={
            <>
              <p className="mb-3 font-semibold text-ink">
                {home?.regionMatchCode} {home?.score ?? 0} –{" "}
                {away?.score ?? 0} {away?.regionMatchCode}
              </p>
              {/* Reopening is possible (ended -> ongoing), so this is not final. */}
              <p>No more events can be recorded until you reopen it.</p>
            </>
          }
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title={`Delete ${pendingDelete.kind}?`}
          busy={busy}
          error={deleteError}
          onConfirm={confirmDelete}
          onClose={() => {
            setPendingDelete(null);
            setDeleteError(null);
          }}
          message={
            <>
              <p className="mb-3">
                <span className="font-semibold text-ink">
                  {pendingDelete.who}
                </span>{" "}
                <span className="font-mono text-xs text-ink-faint">
                  {pendingDelete.detail}
                </span>
              </p>
              <p>{DELETE_WARNING[pendingDelete.kind]}</p>
            </>
          }
        />
      )}
    </>
  );
}

function RecordEventModal({
  kind,
  matchId,
  teams,
  squads,
  onClose,
  onSaved,
}: {
  kind: EventKind;
  matchId: number;
  teams: MatchTeamScoreResponse[];
  squads: TeamDetailResponse[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [matchTeamId, setMatchTeamId] = useState<number>(
    teams[0]?.matchTeamId ?? 0,
  );
  const [playerId, setPlayerId] = useState<string>("");
  const [minute, setMinute] = useState<string>("");
  const [cardType, setCardType] = useState<string>("yellow");
  const [kickOrder, setKickOrder] = useState<string>("");
  const [scored, setScored] = useState<string>("true");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const team = teams.find((t) => t.matchTeamId === matchTeamId);
  const squad = squads.find((s) => s.id === team?.teamId);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const player = playerId === "" ? null : Number(playerId);

      if (kind === "goal") {
        await apiSend("POST", `/matches/${matchId}/goals`, {
          matchTeamId,
          playerId: player,
          minute: minute === "" ? null : Number(minute),
          second: 0,
        });
      } else if (kind === "card") {
        await apiSend("POST", `/matches/${matchId}/cards`, {
          matchTeamId,
          playerId: player,
          cardType,
          minute: minute === "" ? null : Number(minute),
          second: 0,
        });
      } else {
        await apiSend("POST", `/matches/${matchId}/penalties`, {
          matchTeamId,
          playerId: player,
          kickOrder: Number(kickOrder),
          scored: scored === "true",
        });
      }
      onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan event");
    } finally {
      setBusy(false);
    }
  };

  const title =
    kind === "goal" ? "Record goal" : kind === "card" ? "Record card" : "Record penalty kick";

  return (
    <Modal
      title={title}
      onClose={onClose}
      onSubmit={submit}
      saveLabel="Record"
      busy={busy}
      error={error}
    >
      <Field label="TEAM">
        <Segmented
          options={teams.map((t) => ({
            value: t.matchTeamId,
            label: t.regionMatchCode,
          }))}
          value={matchTeamId}
          onChange={(v) => {
            setMatchTeamId(v);
            setPlayerId("");
          }}
        />
      </Field>

      <Field label="PLAYER">
        <select
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          className="rounded-[10px] border border-[rgb(237_235_224_/_0.18)] bg-app px-3.5 py-[11px] text-sm text-ink outline-none transition-colors focus:border-accent/60"
        >
          {/* A goal can be an own goal, so the scorer may be from the other squad. */}
          <option value="">— none —</option>
          {(squad?.players ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              #{p.jerseyNumber ?? "–"} {p.name}
            </option>
          ))}
        </select>
      </Field>

      {kind === "card" && (
        <Field label="CARD TYPE">
          <Segmented
            options={[
              { value: "yellow", label: "Yellow" },
              { value: "red", label: "Red" },
              { value: "second_yellow_red", label: "2nd yellow" },
            ]}
            value={cardType}
            onChange={setCardType}
          />
        </Field>
      )}

      {kind === "penalty" ? (
        <>
          <Field label="KICK ORDER">
            <Input
              type="number"
              min={1}
              value={kickOrder}
              onChange={(e) => setKickOrder(e.target.value)}
              required
            />
          </Field>
          <Field label="RESULT">
            <Segmented
              options={[
                { value: "true", label: "Scored" },
                { value: "false", label: "Missed" },
              ]}
              value={scored}
              onChange={setScored}
            />
          </Field>
        </>
      ) : (
        <Field label="MINUTE">
          <Input
            type="number"
            min={0}
            max={200}
            value={minute}
            onChange={(e) => setMinute(e.target.value)}
            placeholder="67"
          />
        </Field>
      )}
    </Modal>
  );
}
