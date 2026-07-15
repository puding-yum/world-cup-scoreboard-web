"use client";

import { useState } from "react";
import Image from "next/image";
import Flag from "@/components/Flag";
import { ConfirmModal, Field, Input, Modal, PILL } from "@/components/admin/Modal";
import { ErrorState, Loading } from "@/components/StatusMessage";
import { apiSend } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import type { TeamResponse } from "@/lib/types";

interface Draft {
  id: number | null;
  name: string;
  regionMatchCode: string;
  regionFlagCode: string;
}

const BLANK: Draft = {
  id: null,
  name: "",
  regionMatchCode: "",
  regionFlagCode: "",
};

export default function AdminTeamsPage() {
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useResource<TeamResponse[]>(
    "/teams",
    revision,
  );

  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => setRevision((r) => r + 1);

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    setFormError(null);
    try {
      const payload = {
        name: draft.name.trim(),
        regionMatchCode: draft.regionMatchCode.trim().toUpperCase(),
        regionFlagCode: draft.regionFlagCode.trim().toLowerCase(),
      };
      if (draft.id == null) {
        await apiSend("POST", "/teams", payload);
      } else {
        await apiSend("PUT", `/teams/${draft.id}`, payload);
      }
      setDraft(null);
      refresh();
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
      await apiSend("DELETE", `/teams/${draft.id}`);
      setConfirming(false);
      setDraft(null);
      refresh();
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
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-extrabold">TEAMS</h1>
        <button
          type="button"
          onClick={() => setDraft(BLANK)}
          className={PILL.primary}
        >
          + Add team
        </button>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-2">
        {data.map((team) => (
          <div
            key={team.id}
            className="flex items-center gap-3 rounded-[12px] border border-line-soft bg-panel px-4 py-3"
          >
            <Flag src={team.flagUrl} alt={team.name} width={32} height={21} />
            <span className="flex-1 truncate text-[15px] font-bold">
              {team.name}
            </span>
            <span className="font-mono text-xs text-ink-faint">
              {team.regionMatchCode} · {team.regionFlagCode}
            </span>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  id: team.id,
                  name: team.name,
                  regionMatchCode: team.regionMatchCode,
                  regionFlagCode: team.regionFlagCode,
                })
              }
              className={PILL.ghost}
            >
              Edit
            </button>
          </div>
        ))}
      </div>

      {draft && (
        <Modal
          title={draft.id == null ? "Add team" : "Edit team"}
          onClose={() => setDraft(null)}
          onSubmit={save}
          onDelete={draft.id == null ? undefined : () => setConfirming(true)}
          busy={busy}
          error={formError}
        >
          <Field label="TEAM NAME">
            <Input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Argentina"
              required
            />
          </Field>

          <Field label="MATCH CODE">
            <Input
              value={draft.regionMatchCode}
              onChange={(e) =>
                setDraft({ ...draft, regionMatchCode: e.target.value })
              }
              placeholder="ARG"
              maxLength={10}
              required
            />
          </Field>

          <Field label="FLAG CODE">
            <Input
              value={draft.regionFlagCode}
              onChange={(e) =>
                setDraft({ ...draft, regionFlagCode: e.target.value })
              }
              placeholder="ar"
              maxLength={10}
              required
            />
          </Field>

          <FlagPreview code={draft.regionFlagCode.trim().toLowerCase()} />
        </Modal>
      )}

      {confirming && draft && (
        <ConfirmModal
          title="Delete team?"
          busy={busy}
          error={formError}
          onConfirm={remove}
          onClose={() => setConfirming(false)}
          message={
            <>
              <p className="mb-3 font-semibold text-ink">{draft.name}</p>
              {/* players.team_id is ON DELETE CASCADE; match_teams.team_id is RESTRICT. */}
              <p>Its players go too. Blocked if the team is in any match.</p>
            </>
          }
        />
      )}
    </main>
  );
}

/**
 * Live preview straight from flagcdn as the code is typed. Usually ISO 3166-1
 * alpha-2, but flagcdn also serves constituent countries — England is "gb-eng",
 * and plain "gb" would show the Union Jack. Hence up to 10 characters.
 */
function FlagPreview({ code }: { code: string }) {
  const [broken, setBroken] = useState(false);
  const src = code ? `https://flagcdn.com/w80/${code}.png` : null;

  return (
    <div className="flex items-center gap-3">
      {src && !broken ? (
        <Image
          key={src}
          src={src}
          alt=""
          width={40}
          height={26}
          unoptimized
          onError={() => setBroken(true)}
          className="rounded-[3px] border border-line-flag object-cover"
        />
      ) : (
        <div className="h-[26px] w-10 rounded-[3px] border border-line-flag bg-white/5" />
      )}
      <span className="font-mono text-[10px] tracking-[1px] text-ink-faint">
        {code
          ? broken
            ? `NO FLAG FOR "${code.toUpperCase()}"`
            : `FLAGCDN.COM/${code.toUpperCase()}.PNG`
          : "FLAG PREVIEW"}
      </span>
    </div>
  );
}
