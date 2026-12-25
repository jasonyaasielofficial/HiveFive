"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Megaphone, Trash2 } from "lucide-react";

export type HomeAnnouncement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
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

  const deleteItem = (id: string) => {
    if (state.deleted.includes(id)) return;
    updateState({ ...state, deleted: [...state.deleted, id] });
  };

  if (!announcements.length) return null;

  const visible = hydrated
    ? announcements.filter((a) => !state.deleted.includes(a.id))
    : announcements;

  if (!visible.length) return null;

  return (
    <section aria-label="Announcements" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold sm:text-xl">
          <Megaphone size={18} className="text-amber-500" />
          Announcements
        </h2>
        <Link
          href="/announcements"
          className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400"
        >
          View all
        </Link>
      </div>

      <ul className="space-y-2.5">
        {visible.map((a) => {
          const isRead = hydrated && state.read.includes(a.id);
          return (
            <li
              key={a.id}
              className={`hf-card p-4 transition ${
                isRead
                  ? "opacity-80"
                  : "border-amber-400/50 bg-amber-400/[0.04]"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{a.title}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isRead
                          ? "bg-[var(--card-muted)] text-[var(--muted)]"
                          : "bg-[var(--soft)] text-[var(--soft-fg)]"
                      }`}
                    >
                      {isRead ? "Read" : "New"}
                    </span>
                    <span className="text-xs text-[var(--muted)]">{a.created_at.slice(0, 10)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg)]/90">
                    {a.body}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => markRead(a.id)}
                    disabled={isRead}
                    className={`hf-btn-secondary py-1.5 text-xs ${
                      isRead ? "cursor-default opacity-60" : ""
                    }`}
                  >
                    <Check size={14} className={isRead ? "text-emerald-500" : ""} />
                    {isRead ? "Read" : "Mark read"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(a.id)}
                    className="hf-btn-danger py-1.5 text-xs"
                    aria-label={`Delete announcement ${a.title}`}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
