"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Calendar, Clock, FolderKanban, LayoutGrid, List, MapPin } from "lucide-react";
import type { EventStatus, Ev } from "@/lib/events";
import EventStatusBadge from "./status-badge";

type EventItem = Ev & { whenText: string; trackingStatus: EventStatus };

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
      <div className="hf-card flex flex-col items-center p-8 text-center">
        <span className="rounded-2xl bg-[var(--soft)] p-3 text-[var(--accent)]">
          <Calendar size={22} />
        </span>
        <h2 className="mt-3 font-display text-lg font-bold">No events found</h2>
        <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
          Try changing or clearing your filters, or create an event for your community.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/events" className="hf-btn-secondary">
            Clear filters
          </Link>
          <Link href="/events/new" className="hf-btn-primary">
            Create event
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p aria-live="polite" className="text-xs font-medium text-[var(--muted)]">
          Showing <strong className="text-[var(--fg)]">{items.length}</strong> event{items.length === 1 ? "" : "s"}
        </p>
        <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--card-muted)] p-0.5">
          <button
            type="button"
            onClick={() => setLayout("grid")}
            aria-label="Grid view"
            aria-pressed={layout === "grid"}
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
            aria-pressed={layout === "list"}
            className={`rounded-md p-1.5 transition ${
              layout === "list" ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            <List size={15} />
          </button>
        </div>
      </div>

      <ul className={layout === "grid" ? "grid gap-3 sm:grid-cols-2" : "space-y-2.5"}>
        {items.map((e, index) => {
          const isRegistered = registeredSet.has(e.id);
          const deadlineDate = e.deadline_type ? e.end_date || e.start_date : null;
          const n = deadlineDate ? daysLeft(deadlineDate) : null;
          const urgency =
            n === null
              ? null
              : n < 0
                ? { label: `Overdue · ${Math.abs(n)}d`, style: "bg-red-600 text-white" }
                : n === 0
                  ? { label: "Due today", style: "bg-red-500/15 text-red-700 dark:text-red-300" }
                  : n < 3
                    ? { label: `Urgent · ${n}d left`, style: "bg-orange-500/15 text-orange-700 dark:text-orange-300" }
                    : n < 7
                      ? { label: `Coming up · ${n}d left`, style: "bg-sky-500/15 text-sky-700 dark:text-sky-300" }
                      : { label: `${n}d left`, style: "bg-[var(--card-muted)] text-[var(--muted)]" };
          return (
            <li
              key={e.id}
              className="hf-fade-up min-w-0"
              style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
            >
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
                    <EventStatusBadge status={e.trackingStatus} event={e} />
                    {urgency && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${urgency.style}`}
                      >
                        <Clock size={10} />
                        {urgency.label}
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
