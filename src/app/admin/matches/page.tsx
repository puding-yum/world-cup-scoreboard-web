"use client";

import { useState } from "react";
import Flag from "@/components/Flag";
import {
  ConfirmModal,
  Field,
  Input,
  Modal,
  PILL,
  Select,
} from "@/components/admin/Modal";
import { ErrorState, Loading } from "@/components/StatusMessage";
import { apiSend } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useResources } from "@/lib/useResource";
import type { MatchStatus, MatchSummaryResponse, TeamResponse } from "@/lib/types";

type Data = [MatchSummaryResponse[], TeamResponse[]];

const FILTERS = ["all", "upcoming", "ongoing", "ended"] as const;
type Filter = (typeof FILTERS)[number];

const TBD = "";

interface Draft {
  id: number | null;
  matchCode: string;
  bracketPosition: string;
  /** datetime-local value, i.e. the viewer's local time. */
  kickoff: string;
  teamA: string;
  teamB: string;
  originalTeamIds: number[];
  hasEvents: boolean;
}

/** datetime-local <-> ISO. The input is local time; the backend stores UTC. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminMatchesPage() {
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useResources<Data>(
    ["/matches", "/teams"],
    revision,
  );

  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const save = async () => {
    if (!draft) return;

    const teamIds = [draft.teamA, draft.teamB]
      .filter((v) => v !== TBD)
      .map(Number);

    const teamsChanged =
      teamIds.length !== draft.originalTeamIds.length ||
      teamIds.some((id, i) => id !== draft.originalTeamIds[i]);

    // Events hang off match_teams (ON DELETE CASCADE), so swapping the teams
    // necessarily destroys this match's goals, cards and penalties.
    if (teamsChanged && draft.hasEvents) {
      const ok = confirm(
        "Mengganti tim akan MENGHAPUS semua gol, kartu, dan penalti match ini. Lanjutkan?",
      );
      if (!ok) return;
    }

    setBusy(true);
    setFormError(null);
    try {
      const payload = {
        matchCode: draft.matchCode.trim() || null,
        bracketPosition: draft.bracketPosition.trim() || null,
        matchDate: draft.kickoff ? new Date(draft.kickoff).toISOString() : null,
        teamIds,
      };
      if (draft.id == null) {
        await apiSend("POST", "/matches", payload);
      } else {
        await apiSend("PUT", `/matches/${draft.id}`, payload);
      }
      setDraft(null);
      setRevision((r) => r + 1);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (draft?.id == null) return;
    setBusy(true);
    setFormError(null);
    try {
      await apiSend("DELETE", `/matches/${draft.id}`);
      setConfirming(false);
      setDraft(null);
      setRevision((r) => r + 1);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menghapus");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  if (!data) return null;

  const [matches, teams] = data;
  const shown = matches.filter((m) => filter === "all" || m.status === filter);

  const openNew = () =>
    setDraft({
      id: null,
      matchCode: "",
      bracketPosition: "",
      kickoff: "",
      teamA: TBD,
      teamB: TBD,
      originalTeamIds: [],
      hasEvents: false,
    });

  const openEdit = (m: MatchSummaryResponse) =>
    setDraft({
      id: m.id,
      matchCode: m.matchCode ?? "",
      bracketPosition: m.bracketPosition ?? "",
      kickoff: toLocalInput(m.matchDate),
      teamA: m.teams[0] ? String(m.teams[0].teamId) : TBD,
      teamB: m.teams[1] ? String(m.teams[1].teamId) : TBD,
      originalTeamIds: m.teams.map((t) => t.teamId),
      // Any score means goals exist; this only drives the extra warning.
      hasEvents: m.status !== "upcoming",
    });

  return (
    <main>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-extrabold">MATCHES</h1>
        <button type="button" onClick={openNew} className={PILL.primary}>
          + Add match
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase transition-colors ${
              filter === f
                ? "border-accent/60 bg-accent/12 text-accent"
                : "border-line text-ink-secondary hover:text-accent"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {shown.length === 0 ? (
          <div className="empty-state">NO MATCHES</div>
        ) : (
          shown.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line-soft bg-panel px-4 py-3"
            >
              <span className="w-[42px] shrink-0 font-mono text-[11px] text-ink-faint">
                {m.bracketPosition ?? ""}
              </span>

              {/* Mirrored around the score: name · flag · score/vs · flag · name */}
              <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
                <TeamChip team={m.teams[0]} side="left" />

                <span className="shrink-0 px-1 font-score text-[18px] font-bold">
                  {m.status === "upcoming" ? (
                    <span className="text-vs">vs</span>
                  ) : (
                    <>
                      {m.teams[0]?.score ?? 0}
                      <span className="px-1.5 text-dash">–</span>
                      {m.teams[1]?.score ?? 0}
                    </>
                  )}
                </span>

                <TeamChip team={m.teams[1]} side="right" />
              </div>

              <StatusChip status={m.status} />

              <span className="shrink-0 font-mono text-[10px] tracking-[1px] text-ink-faint">
                {formatDateTime(m.matchDate)}
              </span>

              <button
                type="button"
                onClick={() => openEdit(m)}
                className={PILL.ghost}
              >
                Edit
              </button>
            </div>
          ))
        )}
      </div>

      {draft && (
        <Modal
          title={draft.id == null ? "Add match" : "Edit match"}
          onClose={() => setDraft(null)}
          onSubmit={save}
          onDelete={draft.id == null ? undefined : () => setConfirming(true)}
          busy={busy}
          error={formError}
        >
          <Field label="MATCH CODE">
            <Input
              value={draft.matchCode}
              onChange={(e) => setDraft({ ...draft, matchCode: e.target.value })}
              placeholder="M104"
            />
          </Field>

          <Field label="BRACKET POSITION">
            <Input
              value={draft.bracketPosition}
              onChange={(e) =>
                setDraft({ ...draft, bracketPosition: e.target.value })
              }
              placeholder="QF1"
            />
          </Field>

          <Field label="KICK-OFF (LOCAL TIME)">
            <Input
              type="datetime-local"
              value={draft.kickoff}
              onChange={(e) => setDraft({ ...draft, kickoff: e.target.value })}
            />
          </Field>
          {/* The backend stores UTC; show exactly what will be sent. */}
          <p className="-mt-2 font-mono text-[10px] tracking-[1px] text-ink-faint">
            {draft.kickoff
              ? `SENT AS ${new Date(draft.kickoff).toISOString()}`
              : "NO KICK-OFF SET"}
          </p>

          <Field label="TEAM A">
            <Select
              value={draft.teamA}
              onChange={(e) => setDraft({ ...draft, teamA: e.target.value })}
            >
              <option value={TBD}>TBD — decided later</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="TEAM B">
            <Select
              value={draft.teamB}
              onChange={(e) => setDraft({ ...draft, teamB: e.target.value })}
            >
              <option value={TBD}>TBD — decided later</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
        </Modal>
      )}

      {confirming && draft && (
        <ConfirmModal
          title="Delete match?"
          busy={busy}
          error={formError}
          onConfirm={remove}
          onClose={() => setConfirming(false)}
          message={
            <>
              <p className="mb-3 font-semibold text-ink">
                {[draft.bracketPosition, draft.matchCode]
                  .filter(Boolean)
                  .join(" · ") || "Match"}
              </p>
              {/* match_teams CASCADEs from matches, and events CASCADE from that. */}
              <p>Its goals, cards and penalties go too.</p>
            </>
          }
        />
      )}
    </main>
  );
}

function TeamChip({
  team,
  side,
}: {
  team: MatchSummaryResponse["teams"][number] | undefined;
  side: "left" | "right";
}) {
  // The left team mirrors: name first, then flag against the score.
  const align = side === "left" ? "justify-end text-right" : "";

  if (!team) {
    // Winner not decided yet — the admin fills this in manually, no auto-advance.
    return (
      <div className={`flex min-w-0 flex-1 items-center gap-2 ${align}`}>
        <span className="truncate text-sm font-semibold text-gold">TBD</span>
      </div>
    );
  }

  const name = <span className="truncate text-sm font-semibold">{team.name}</span>;
  const flag = <Flag src={team.flagUrl} alt="" width={24} height={16} />;

  return (
    <div className={`flex min-w-0 flex-1 items-center gap-2 ${align}`}>
      {side === "left" ? (
        <>
          {name}
          {flag}
        </>
      ) : (
        <>
          {flag}
          {name}
        </>
      )}
    </div>
  );
}

function StatusChip({ status }: { status: MatchStatus }) {
  const style =
    status === "ongoing"
      ? "border-accent/60 text-accent"
      : status === "ended"
        ? "border-line text-ink-faint"
        : "border-line text-ink-secondary";

  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[1.5px] ${style}`}
    >
      {status === "ongoing" ? "● LIVE" : status.toUpperCase()}
    </span>
  );
}
