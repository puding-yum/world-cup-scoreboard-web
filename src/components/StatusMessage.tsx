/** Shared loading / error / empty states so every page speaks the same language. */

export function Loading({ label = "LOADING" }: { label?: string }) {
  return <div className="empty-state">{label}…</div>;
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="empty-state border-card-red/40 text-card-red">
      {message.toUpperCase()}
    </div>
  );
}

export function EmptyState({ label }: { label: string }) {
  return <div className="empty-state">{label}</div>;
}
