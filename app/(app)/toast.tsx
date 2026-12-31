"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function Toast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const message = params.get("error") ?? params.get("msg");
  const isEventDetail = /^\/events\/[^/]+$/.test(pathname) && pathname !== "/events/ics";
  const eventSuccessMessages = [
    "Event saved.",
    "Event updated.",
    "You’re registered.",
    "Registration cancelled.",
    "Reminder setting saved.",
    "Invitation sent to the member’s HiveFive notifications.",
    "Member added as an event attendee.",
    "Saved.",
  ];
  const isProjectPage = pathname === "/projects" || /^\/projects\/[^/]+$/.test(pathname);
  const projectSuccessMessages = ["Saved.", "Project and all its events deleted."];
  const isProjectError =
    params.has("msg") && isProjectPage && !projectSuccessMessages.includes(message ?? "");
  const isSettingsError = params.has("msg") && pathname === "/settings" && message !== "Saved.";
  const isError =
    params.has("error") ||
    isProjectError ||
    isSettingsError ||
    (params.has("msg") &&
      (pathname === "/events/new" ||
        /^\/events\/[^/]+\/edit$/.test(pathname) ||
        (isEventDetail &&
          !eventSuccessMessages.includes(message ?? "") &&
          !message?.startsWith("Sent an immediate reminder to "))));
  const [visible, setVisible] = useState<{ message: string; isError: boolean } | null>(null);

  useEffect(() => {
    if (!message) {
      setVisible(null);
      return;
    }
    setVisible({ message, isError });
    const timer = setTimeout(() => setVisible(null), 4500);
    return () => clearTimeout(timer);
  }, [message, isError]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(null);
    const next = new URLSearchParams(params.toString());
    next.delete("msg");
    next.delete("error");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div
      role={visible.isError ? "alert" : "status"}
      aria-live={visible.isError ? "assertive" : "polite"}
      className={`hf-toast-enter hf-glass fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-xl sm:max-w-sm ${
        visible.isError
          ? "border-red-500/40 text-red-700 dark:text-red-300"
          : "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
      }`}
    >
      {visible.isError ? (
        <AlertCircle size={16} className="shrink-0 text-red-600 dark:text-red-300" />
      ) : (
        <CheckCircle2 size={16} className="shrink-0 text-emerald-600 dark:text-emerald-300" />
      )}
      <span className="min-w-0 flex-1">{visible.message}</span>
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
