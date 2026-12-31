"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Ev } from "@/lib/events";
import EventsList from "./events-list";

type EventItem = Ev & { whenText: string };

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
      <form className="hf-card grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-7">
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
        <select className="hf-input" name="category" defaultValue={initialFilters.category} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select className="hf-input" name="project" defaultValue={initialFilters.project} aria-label="Project">
          <option value="">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
        <input className="hf-input" type="date" name="date" defaultValue={initialFilters.date} aria-label="Date" />
        <select className="hf-input" name="show" defaultValue={initialFilters.show} aria-label="Show">
          <option value="">Upcoming</option>
          <option value="deadlines">Deadlines</option>
          <option value="all">All, including past</option>
        </select>
        <div className="flex gap-2">
          <select className="hf-input" name="sort" defaultValue={initialFilters.sort} aria-label="Sort">
            <option value="">By date</option>
            <option value="recent">Recently added</option>
            <option value="popular">Most registrations</option>
          </select>
          <button type="submit" className="hf-btn-primary shrink-0 px-3.5">
            Apply
          </button>
        </div>
      </form>
      <EventsList items={filteredItems} registeredIds={registeredIds} todayStr={todayStr} />
    </>
  );
}
