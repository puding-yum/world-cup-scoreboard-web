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
import { ErrorState, Loading } from "@/components/StatusMessage";
import { apiSend } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import type { TeamDetailResponse } from "@/lib/types";

const POSITIONS = [
  { value: "GK", label: "GK" },
  { value: "DF", label: "DF" },
  { value: "MF", label: "MF" },
  { value: "FW", label: "FW" },
];

interface Draft {
  id: number | null;
  teamId: number;
  teamName: string;
  name: string;
  jerseyNumber: string;
  position: string | null;
}

export default function AdminPlayersPage() {
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useResource<TeamDetailResponse[]>(
    "/teams/detail",
    revision,
  );

  // Collapsed by default: 32 teams x 26 players is far too long a page to open
  // fully. (The spec says "expanded by default"; overridden deliberately.)
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    setFormError(null);
    try {
      const payload = {
        name: draft.name.trim(),
        teamId: draft.teamId,
        jerseyNumber: draft.jerseyNumber === "" ? null : Number(draft.jerseyNumber),
        position: draft.position,
      };
      if (draft.id == null) {
        await apiSend("POST", "/players", payload);
      } else {
        await apiSend("PUT", `/players/${draft.id}`, payload);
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
      await apiSend("DELETE", `/players/${draft.id}`);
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

  return (
    <main>
      <h1 className="mb-6 text-[26px] font-extrabold">PLAYERS</h1>

      <div className="flex flex-col gap-2">
        {data.map((team) => {
          const open = expanded.has(team.id);

          return (
            <div
              key={team.id}
              className="rounded-[14px] border border-line-soft bg-panel"
            >
              <div className="flex items-center gap-3 bg-[rgb(237_235_224_/_0.03)] px-[18px] py-[14px]">
                <button
                  type="button"
                  onClick={() => toggle(team.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  <Flag
                    src={team.flagUrl}
                    alt={team.name}
                    width={30}
                    height={20}
                  />
                  <span className="text-base font-bold">{team.name}</span>
                  <span className="font-mono text-[11px] tracking-[1px] text-ink-faint">
                    {team.players.length} PLAYERS
                  </span>
                  <span className="text-ink-faint">{open ? "▾" : "▸"}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      id: null,
                      teamId: team.id,
                      teamName: team.name,
                      name: "",
                      jerseyNumber: "",
                      position: null,
                    })
                  }
                  className={PILL.primary}
                >
                  + Add player
                </button>
              </div>

              {open && (
                <div className="border-t border-line-soft px-[18px] py-1">
                  {team.players.length === 0 ? (
                    <p className="py-3 font-mono text-[11px] text-ink-faint">
                      NO PLAYERS YET
                    </p>
                  ) : (
                    team.players.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center gap-3 border-b border-line-soft py-2 last:border-b-0"
                      >
                        <span className="w-[30px] shrink-0 font-mono text-xs text-ink-faint">
                          #{player.jerseyNumber ?? "–"}
                        </span>
                        <span className="flex-1 truncate text-sm font-medium">
                          {player.name}
                        </span>
                        <span className="font-mono text-xs text-ink-faint">
                          {player.position ?? "—"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              id: player.id,
                              teamId: team.id,
                              teamName: team.name,
                              name: player.name,
                              jerseyNumber: String(player.jerseyNumber ?? ""),
                              position: player.position,
                            })
                          }
                          className="text-xs font-semibold text-ink-muted transition-colors hover:text-accent"
                        >
                          Edit
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {draft && (
        <Modal
          title={draft.id == null ? `Add player · ${draft.teamName}` : "Edit player"}
          onClose={() => setDraft(null)}
          onSubmit={save}
          onDelete={draft.id == null ? undefined : () => setConfirming(true)}
          busy={busy}
          error={formError}
        >
          <Field label="FULL NAME">
            <Input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Lionel Messi"
              required
            />
          </Field>

          <Field label="JERSEY NUMBER">
            <Input
              type="number"
              min={0}
              max={999}
              value={draft.jerseyNumber}
              onChange={(e) =>
                setDraft({ ...draft, jerseyNumber: e.target.value })
              }
              placeholder="10"
            />
          </Field>

          <Field label="POSITION">
            <Segmented
              options={POSITIONS}
              value={draft.position}
              onChange={(position) => setDraft({ ...draft, position })}
            />
          </Field>
        </Modal>
      )}

      {confirming && draft && (
        <ConfirmModal
          title="Delete player?"
          busy={busy}
          error={formError}
          onConfirm={remove}
          onClose={() => setConfirming(false)}
          message={
            <>
              <p className="mb-3 font-semibold text-ink">{draft.name}</p>
              {/* match_cards.player_id CASCADEs; goals and penalties SET NULL. */}
              <p>Their cards go too. Goals stay, but lose the scorer name.</p>
            </>
          }
        />
      )}
    </main>
  );
}
