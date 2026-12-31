"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, FolderKanban, Megaphone, Trash2, User } from "lucide-react";
import LinkifiedText from "../linkified-text";

export type HomeAnnouncement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  author_name: string;
  project_id?: string | null;
  project_name?: string | null;
};

type StoredState = {
  read: string[];
  deleted: string[];
};

const emptyState: StoredState = { read: [], deleted: [] };

export default function HomeAnnouncements({
  announcements,
  uid,
}: {
  announcements: HomeAnnouncement[];
  uid: string;
}) {
  const storageKey = `hivefive:announcements:${uid}`;
  const [state, setState] = useState<StoredState>(emptyState);
  const [hydrated, setHydrated] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<HomeAnnouncement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredState>;
        setState({
          read: Array.isArray(parsed.read) ? parsed.read : [],
          deleted: Array.isArray(parsed.deleted) ? parsed.deleted : [],
        });
      }
    } catch {}
    setHydrated(true);
  }, [storageKey]);

  const updateState = (next: StoredState) => {
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const markRead = (id: string) => {
    if (state.read.includes(id)) return;
    updateState({ ...state, read: [...state.read, id] });
  };

  const confirmDelete = () => {
    if (!confirmTarget) return;
    if (!state.deleted.includes(confirmTarget.id)) {
      updateState({ ...state, deleted: [...state.deleted, confirmTarget.id] });
    }
    setConfirmTarget(null);
  };

  if (!announcements.length) {
    return (
      <section aria-label="Important Announcements" className="hf-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="font-display flex items-center gap-2 font-bold">
            <Megaphone size={17} className="text-[var(--accent)]" />
            Announcements
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">There are no announcements to catch up on.</p>
        </div>
        <Link href="/announcements" className="text-sm font-semibold text-[var(--accent)] hover:underline">
          Browse announcements
        </Link>
      </section>
    );
  }

  const visible = hydrated ? announcements.filter((a) => !state.deleted.includes(a.id)) : announcements;

  return (
    <section aria-label="Important Announcements" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold">
          <Megaphone size={17} className="text-[var(--accent)]" />
          Announcements
        </h2>
        <Link href="/announcements" className="text-xs font-medium text-[var(--accent)] hover:underline">
          View all
        </Link>
      </div>

      {visible.length ? (
        <ul className="space-y-2.5">
          {visible.map((a, index) => {
            const isRead = hydrated && state.read.includes(a.id);
            const isImportant = /important|urgent|deadline|mandatory|exam/i.test(`${a.title} ${a.body}`);
            return (
              <li
                key={a.id}
                style={{ animationDelay: `${index * 55}ms` }}
                className={`hf-card hf-fade-up p-4 ${
                  isRead
                    ? "opacity-80"
                    : isImportant
                      ? "border-[var(--accent)]/60 bg-[var(--soft)]"
                      : "border-[var(--line)]"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{a.title}</h3>
                      {a.project_id && a.project_name && (
                        <Link
                          href={`/projects/${a.project_id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
                        >
                          <FolderKanban size={11} className="text-[var(--accent)]" />
                          {a.project_name}
                        </Link>
                      )}
                      {isImportant && (
                        <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                          Important
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isRead
                            ? "bg-[var(--card-muted)] text-[var(--muted)]"
                            : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {isRead ? "Read" : "Unread"}
                      </span>
                    </div>
                    <p className="min-w-0 break-words whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg)]/90">
                      <LinkifiedText text={a.body} />
                    </p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1">
                        <User size={12} />
                        {a.author_name}
                      </span>
                      <span>•</span>
                      <span>{a.created_at.slice(0, 10)}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => markRead(a.id)}
                      disabled={isRead}
                      className={`hf-btn-secondary py-1.5 text-xs ${isRead ? "cursor-default opacity-60" : ""}`}
                    >
                      <Check size={13} className={isRead ? "text-emerald-500" : ""} />
                      {isRead ? "Read" : "Mark read"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(a)}
                      className="hf-btn-danger py-1.5 text-xs"
                      aria-label={`Delete announcement ${a.title}`}
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="hf-card border-dashed p-5 text-sm text-[var(--muted)]">
          You’ve cleared all announcements from this view.{" "}
          <Link href="/announcements" className="font-semibold text-[var(--accent)] hover:underline">
            Browse all announcements
          </Link>
        </p>
      )}

      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-ann-title"
        >
          <div className="hf-card w-full max-w-sm space-y-4 p-5 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-red-500/15 p-2 text-red-500">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 id="confirm-delete-ann-title" className="font-display text-base font-bold">
                  Remove announcement?
                </h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  “{confirmTarget.title}” will be removed from your home screen. You can still view all announcements in
                  the Announcements page.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmTarget(null)} className="hf-btn-secondary">
                Cancel
              </button>
              <button type="button" onClick={confirmDelete} className="hf-btn-danger">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
