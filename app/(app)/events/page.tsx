import Link from "next/link";
import { ArrowRight, Plus, Search } from "lucide-react";
import { db } from "@/lib/supabase";
import { allEvents, last, today, when } from "@/lib/events";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const [all, countsRes] = await Promise.all([
    allEvents(),
    p.sort === "popular" ? db().then((s) => s.rpc("registration_counts")) : Promise.resolve(null),
  ]);
  const q = (p.q ?? "").toLowerCase();
  const list = all.filter(
    (e) =>
      [e.title, e.description, e.organizer, e.venue, e.projects?.name, e.event_categories.name]
        .join(" ")
        .toLowerCase()
        .includes(q) &&
      (!p.category || e.event_categories.name === p.category) &&
      (!p.date || (!!e.start_date && e.start_date <= p.date && last(e) >= p.date)) &&
      (p.show === "all" || !!p.date || (last(e) >= today() && e.status !== "archived")) &&
      (p.show !== "deadlines" || !!e.deadline_type)
  );

  if (p.sort === "recent") list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (p.sort === "popular" && countsRes) {
    const n = new Map((countsRes.data as { event_id: string; n: number }[] | null)?.map((r) => [r.event_id, r.n]));
    list.sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0));
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">All events</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Search, filter, and discover upcoming sessions and deadlines.</p>
        </div>
        <Link href="/events/new" className="hf-btn-primary self-start sm:self-auto">
          <Plus size={16} />
          Create event
        </Link>
      </header>

      <form className="hf-card grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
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
          <button type="submit" className="hf-btn-primary shrink-0 px-4">
            Apply
          </button>
        </div>
      </form>

      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((e) => (
            <li key={e.id} className="min-w-0">
              <Link
                href={`/events/${e.id}`}
                className="hf-card group flex h-full min-w-0 items-start justify-between gap-3 p-4 transition hover:border-amber-400/60"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card-muted)] px-2.5 py-0.5 text-xs font-medium">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
                      {e.event_categories.name}
                    </span>
                    {e.status !== "published" && (
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-xs font-semibold capitalize text-[var(--soft-fg)]">
                        {e.status}
                      </span>
                    )}
                  </div>
                  <h2 className="font-semibold leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400">
                    {e.title}
                  </h2>
                  <p className="text-sm text-[var(--muted)]">{when(e)}</p>
                  {(e.venue || e.projects?.name) && (
                    <p className="truncate text-xs text-[var(--muted)]">
                      {[e.venue, e.projects?.name].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <ArrowRight size={16} className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hf-card p-8 text-center">
          <p className="font-medium">No events match your filters</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Try clearing some filters or create a new event.</p>
          <Link href="/events" className="hf-btn-secondary mt-4">
            Reset filters
          </Link>
        </div>
      )}
    </div>
  );
}
