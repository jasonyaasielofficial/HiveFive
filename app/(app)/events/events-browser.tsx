"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { eventStatusLabels, type EventStatus } from "@/lib/event-status";
import type { Ev } from "@/lib/events";
import EventsList from "./events-list";

type EventItem = Ev & { whenText: string; trackingStatus: EventStatus };

type EventsBrowserProps = {
  items: EventItem[];
  categories: string[];
  projects: { id: string; name: string }[];
  registeredIds: string[];
  todayStr: string;
  initialFilters: {
    q: string;
    category: string;
    project: string;
    date: string;
    show: string;
    sort: string;
    status: string;
  };
};

export default function EventsBrowser({
  items,
  categories,
  projects,
  registeredIds,
  todayStr,
  initialFilters,
}: EventsBrowserProps) {
  const [query, setQuery] = useState(initialFilters.q);

  useEffect(() => {
    setQuery(initialFilters.q);
  }, [initialFilters.q]);

  const filteredItems = useMemo(() => {
    const q = query.toLowerCase();
    if (!q) return items;
    return items.filter((e) =>
      [e.title, e.description, e.organizer, e.venue, e.projects?.name, e.event_categories.name]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [items, query]);

  return (
    <>
      <form aria-label="Filter events" className="hf-card grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-8">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            className="hf-input pl-9"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search events or projects"
            aria-label="Search"
          />
        </div>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-[var(--muted)]">
          <span>Category</span>
          <select className="hf-input text-sm font-normal" name="category" defaultValue={initialFilters.category}>
            <option value="">All categories</option>
            {categories.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-[var(--muted)]">
          <span>Project</span>
          <select className="hf-input text-sm font-normal" name="project" defaultValue={initialFilters.project}>
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-[var(--muted)]">
          <span>Date</span>
          <input className="hf-input text-sm font-normal" type="date" name="date" defaultValue={initialFilters.date} />
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-[var(--muted)]">
          <span>Status</span>
          <select className="hf-input text-sm font-normal" name="status" defaultValue={initialFilters.status}>
            <option value="">All statuses</option>
            {(Object.entries(eventStatusLabels) as [EventStatus, string][]).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-xs font-semibold text-[var(--muted)]">
          <span>Show</span>
          <select className="hf-input text-sm font-normal" name="show" defaultValue={initialFilters.show}>
            <option value="">Upcoming</option>
            <option value="deadlines">Deadlines</option>
            <option value="all">All, including past</option>
          </select>
        </label>
        <div className="flex gap-2">
          <label className="grid min-w-0 flex-1 gap-1 text-xs font-semibold text-[var(--muted)]">
            <span>Sort</span>
            <select className="hf-input text-sm font-normal" name="sort" defaultValue={initialFilters.sort}>
              <option value="">By date</option>
              <option value="recent">Recently added</option>
              <option value="popular">Most registrations</option>
            </select>
          </label>
          <button type="submit" className="hf-btn-primary mt-auto shrink-0 self-end px-3.5">
            Apply
          </button>
        </div>
      </form>
      <EventsList items={filteredItems} registeredIds={registeredIds} todayStr={todayStr} />
    </>
  );
}
