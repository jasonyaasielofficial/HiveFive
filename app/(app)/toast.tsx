"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, X } from "lucide-react";

export default function Toast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const msg = params.get("msg");
  const [visible, setVisible] = useState<string | null>(null);

  useEffect(() => {
    if (!msg) {
      setVisible(null);
      return;
    }
    setVisible(msg);
    const timer = setTimeout(() => setVisible(null), 4500);
    return () => clearTimeout(timer);
  }, [msg]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(null);
    const next = new URLSearchParams(params.toString());
    next.delete("msg");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--card)] px-4 py-3 text-sm font-medium shadow-lg"
    >
      <CheckCircle2 size={16} className="shrink-0 text-[var(--accent)]" />
      <span className="min-w-0 flex-1">{visible}</span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
      >
        <X size={14} />
      </button>
    </div>
  );
}
