import Link from "next/link";
import { Plus } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { allEvents, getEventStatus, last, today, when } from "@/lib/events";
import EventsBrowser from "./events-browser";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const [all, countsRes, projectsRes, regRes] = await Promise.all([
    allEvents(),
    p.sort === "popular" ? supabase.rpc("registration_counts") : Promise.resolve(null),
    supabase.from("projects").select("id,name").order("name"),
    user
      ? supabase.from("event_registrations").select("event_id").eq("user_id", user.id).eq("status", "registered")
      : Promise.resolve({ data: [] as { event_id: string }[] }),
  ]);

  const list = all.filter(
    (e) =>
      (!p.category || e.event_categories.name === p.category) &&
      (!p.project || e.project_id === p.project) &&
      (!p.date || (!!e.start_date && e.start_date <= p.date && last(e) >= p.date)) &&
      (!p.status || getEventStatus(e) === p.status) &&
      (p.show === "all" || !!p.date || !!p.status || (last(e) >= today() && e.status !== "archived")) &&
      (p.show !== "deadlines" || !!e.deadline_type)
  );

  if (p.sort === "recent") list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (p.sort === "popular" && countsRes) {
    const n = new Map((countsRes.data as { event_id: string; n: number }[] | null)?.map((r) => [r.event_id, r.n]));
    list.sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0));
  }

  const todayStr = today();
  const items = list.map((e) => ({ ...e, whenText: when(e), trackingStatus: getEventStatus(e) }));
  const registeredIds = (regRes.data ?? []).map((r) => r.event_id);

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
        registeredIds={registeredIds}
        todayStr={todayStr}
        initialFilters={{
          q: p.q ?? "",
          category: p.category ?? "",
          project: p.project ?? "",
          date: p.date ?? "",
          show: p.show ?? "",
          sort: p.sort ?? "",
          status: p.status ?? "",
        }}
      />
    </div>
  );
}
