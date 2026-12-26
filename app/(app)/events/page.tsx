import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/supabase";
import { allEvents, last, today, when } from "@/lib/events";
import EventsBrowser from "./events-browser";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const supabase = await db();
  const [all, countsRes, projectsRes] = await Promise.all([
    allEvents(),
    p.sort === "popular" ? supabase.rpc("registration_counts") : Promise.resolve(null),
    supabase.from("projects").select("id,name").order("name"),
  ]);

  const list = all.filter(
    (e) =>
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

      <EventsBrowser
        items={items}
        categories={[...new Set(all.map((e) => e.event_categories.name))]}
        projects={projectsRes.data ?? []}
        initialFilters={{
          q: p.q ?? "",
          category: p.category ?? "",
          project: p.project ?? "",
          date: p.date ?? "",
          show: p.show ?? "",
          sort: p.sort ?? "",
        }}
      />
    </div>
  );
}
