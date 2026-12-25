import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { db } from "@/lib/supabase";
import { allEvents, last, today, when } from "@/lib/events";
import EventsList from "./events-list";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const supabase = await db();
  const [all, countsRes, projectsRes] = await Promise.all([
    allEvents(),
    p.sort === "popular" ? supabase.rpc("registration_counts") : Promise.resolve(null),
    supabase.from("projects").select("id,name").order("name"),
  ]);

  const q = (p.q ?? "").toLowerCase();
  const list = all.filter(
    (e) =>
      [e.title, e.description, e.organizer, e.venue, e.projects?.name, e.event_categories.name]
        .join(" ")
        .toLowerCase()
        .includes(q) &&
      (!p.category || e.event_categories.name === p.category) &&
      (!p.project || e.project_id === p.project) &&
      (!p.date || (!!e.start_date && e.start_date <= p.date && last(e) >= p.date)) &&
      (p.show === "all" || !!p.date || (last(e) >= today() && e.status !== "archived")) &&
      (p.show !== "deadlines" || !!e.deadline_type)
  );

  if (p.sort === "recent") list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (p.sort === "popular" && countsRes) {
    const n = new Map((countsRes.data as { event_id: string; n: number }[] | null)?.map((r) => [r.event_id, r.n]));
    list.sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0));
  }

  const items = list.map((e) => ({ ...e, whenText: when(e) }));

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">All Events</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Search, filter, and discover upcoming sessions, workshops, and deadlines.
          </p>
        </div>
        <Link href="/events/new" className="hf-btn-primary self-start sm:self-auto">
          <Plus size={16} />
          Create Event
        </Link>
      </header>

      <form className="hf-card grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-7">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            className="hf-input pl-9"
            name="q"
            defaultValue={p.q}
            placeholder="Search events or projects"
            aria-label="Search"
          />
        </div>
        <select className="hf-input" name="category" defaultValue={p.category} aria-label="Category">
          <option value="">All categories</option>
          {[...new Set(all.map((e) => e.event_categories.name))].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select className="hf-input" name="project" defaultValue={p.project} aria-label="Project">
          <option value="">All projects</option>
          {projectsRes.data?.map((pr) => (
            <option key={pr.id} value={pr.id}>
              {pr.name}
            </option>
          ))}
        </select>
        <input className="hf-input" type="date" name="date" defaultValue={p.date} aria-label="Date" />
        <select className="hf-input" name="show" defaultValue={p.show} aria-label="Show">
          <option value="">Upcoming</option>
          <option value="deadlines">Deadlines</option>
          <option value="all">All, including past</option>
        </select>
        <div className="flex gap-2">
          <select className="hf-input" name="sort" defaultValue={p.sort} aria-label="Sort">
            <option value="">By date</option>
            <option value="recent">Recently added</option>
            <option value="popular">Most registrations</option>
          </select>
          <button type="submit" className="hf-btn-primary shrink-0 px-3.5">
            Apply
          </button>
        </div>
      </form>

      <EventsList items={items} />
    </div>
  );
}
