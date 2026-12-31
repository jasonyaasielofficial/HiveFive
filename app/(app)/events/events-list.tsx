"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Calendar, Clock, FolderKanban, LayoutGrid, List, MapPin } from "lucide-react";
import type { Ev } from "@/lib/events";

type EventItem = Ev & { whenText: string };

export default function EventsList({
  items,
  registeredIds,
  todayStr,
}: {
  items: EventItem[];
  registeredIds: string[];
  todayStr: string;
}) {
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const registeredSet = new Set(registeredIds);
  const daysLeft = (d: string) => Math.round((Date.parse(d) - Date.parse(todayStr)) / 86400000);

  if (!items.length) {
    return (
      <div className="hf-card p-8 text-center">
        <p className="font-medium">No events match your filters</p>
        <p className="mt-1 text-sm text-[var(--muted)]">Try clearing some filters or create a new event.</p>
        <Link href="/events" className="hf-btn-secondary mt-4">
          Reset filters
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[var(--muted)]">
          Showing <strong className="text-[var(--fg)]">{items.length}</strong> event{items.length === 1 ? "" : "s"}
        </p>
        <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--card-muted)] p-0.5">
          <button
            type="button"
            onClick={() => setLayout("grid")}
            aria-label="Grid view"
            className={`rounded-md p-1.5 transition ${
              layout === "grid" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            onClick={() => setLayout("list")}
            aria-label="List view"
            className={`rounded-md p-1.5 transition ${
              layout === "list" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            <List size={15} />
          </button>
        </div>
      </div>

      <ul className={layout === "grid" ? "grid gap-3 sm:grid-cols-2" : "space-y-2.5"}>
        {items.map((e) => {
          const isRegistered = registeredSet.has(e.id);
          const deadlineDate = e.deadline_type ? e.end_date || e.start_date : null;
          const n = deadlineDate ? daysLeft(deadlineDate) : null;
          return (
            <li key={e.id} className="min-w-0">
              <Link
                href={`/events/${e.id}`}
                className={`hf-card group flex h-full min-w-0 items-start justify-between gap-3 p-4 hover:-translate-y-0.5 hover:border-[var(--accent)]/60 ${
                  layout === "list" ? "sm:items-center" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card-muted)] px-2.5 py-0.5 text-xs font-medium">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
                      {e.event_categories.name}
                    </span>
                    {e.projects?.name && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                        <FolderKanban size={11} className="text-[var(--accent)]" />
                        {e.projects.name}
                      </span>
                    )}
                    {isRegistered && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Registered
                      </span>
                    )}
                    {n !== null && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          n <= 1
                            ? "bg-red-500/15 text-red-500"
                            : "bg-[var(--soft)] text-[var(--soft-fg)]"
                        }`}
                      >
                        <Clock size={10} />
                        {n < 0 ? "Closed" : n === 0 ? "Due today" : `${n}d left`}
                      </span>
                    )}
                    {e.status !== "published" && (
                      <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-xs font-semibold capitalize text-[var(--soft-fg)]">
                        {e.status}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display break-words text-base font-bold leading-snug group-hover:text-[var(--accent)]">
                    {e.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} />
                      {e.whenText}
                    </span>
                    {e.venue && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin size={12} />
                        {e.venue}
                      </span>
                    )}
                  </div>
                </div>
                <ArrowRight
                  size={16}
                  className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
