"use client";

import { useRouter } from "next/navigation";

export default function BackButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className="mb-4 text-[13px] font-semibold text-ink-muted transition-colors hover:text-accent"
    >
      ← Back
    </button>
  );
}
