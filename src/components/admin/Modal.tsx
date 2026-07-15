"use client";

import { useEffect, type ReactNode } from "react";

/** Shared dialog + form primitives for every admin modal. */

export function Modal({
  title,
  onClose,
  onSubmit,
  onDelete,
  saveLabel = "Save",
  busy = false,
  error,
  children,
}: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  onDelete?: () => void;
  saveLabel?: string;
  busy?: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(6_10_7_/_0.75)] p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[18px] border border-[rgb(237_235_224_/_0.15)] bg-panel p-[26px] shadow-[0_24px_60px_rgba(0,0,0,.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-[19px] font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted transition-colors hover:text-accent"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="flex flex-col gap-4"
        >
          {children}

          {error && <p className="text-xs text-card-red">{error}</p>}

          <div className="mt-2 flex items-center gap-2">
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                disabled={busy}
                className="rounded-[10px] border border-card-red/60 px-4 py-2 text-[13px] font-semibold text-card-red transition-colors hover:bg-card-red/10 disabled:opacity-50"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="ml-auto rounded-[10px] border border-line px-4 py-2 text-[13px] font-semibold text-ink-secondary transition-colors hover:text-accent disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-[10px] bg-accent px-4 py-2 text-[13px] font-bold text-app transition-colors hover:bg-[#6FE8A3] disabled:opacity-50"
            >
              {busy ? "…" : saveLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Destructive confirmation. Deleting an event is not cosmetic — the score is
 * derived from the goal rows, so removing a goal changes the scoreline the
 * public client is showing live. Say so.
 */
export function ConfirmModal({
  title,
  message,
  confirmLabel = "Delete",
  busy = false,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(6_10_7_/_0.75)] p-4 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] rounded-[18px] border border-[rgb(237_235_224_/_0.15)] bg-panel p-[26px] shadow-[0_24px_60px_rgba(0,0,0,.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <h2 className="text-[19px] font-extrabold text-card-red">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted transition-colors hover:text-accent"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="text-sm leading-relaxed text-ink-secondary">{message}</div>

        {error && <p className="mt-3 text-xs text-card-red">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-[10px] border border-line px-4 py-2 text-[13px] font-semibold text-ink-secondary transition-colors hover:text-accent disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="rounded-[10px] bg-card-red px-4 py-2 text-[13px] font-bold text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-[11px] font-semibold tracking-[2px] text-ink-faint">
        {label}
      </span>
      {children}
    </label>
  );
}

const CONTROL =
  "rounded-[10px] border border-[rgb(237_235_224_/_0.18)] bg-app px-3.5 py-[11px] text-sm text-ink outline-none transition-colors focus:border-accent/60";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={CONTROL} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={CONTROL} />;
}

/** Pill group — used for card type, position, scored/missed, team choice. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors ${
            value === o.value
              ? "border-accent/60 bg-accent/12 text-accent"
              : "border-line text-ink-secondary hover:text-accent"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Shared button styles for the page-level actions. */
export const PILL = {
  primary:
    "rounded-full border border-accent/60 bg-accent/12 px-4 py-2 text-[13px] font-semibold text-accent transition-colors hover:bg-accent/20 disabled:opacity-40",
  warn: "rounded-full border border-card-yellow/60 bg-card-yellow/12 px-4 py-2 text-[13px] font-semibold text-card-yellow transition-colors hover:bg-card-yellow/20",
  neutral:
    "rounded-full border border-line px-4 py-2 text-[13px] font-semibold text-ink-secondary transition-colors hover:text-accent",
  danger:
    "rounded-full border border-card-red/60 px-4 py-2 text-[13px] font-semibold text-card-red transition-colors hover:bg-card-red/12",
  ghost:
    "rounded-[8px] border border-line px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-accent/50 hover:text-accent",
};
