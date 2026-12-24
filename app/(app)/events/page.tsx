import Link from "next/link";
import { db } from "@/lib/supabase";
import { allEvents, last, today, when } from "@/lib/events";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const all = await allEvents();
  const q = (p.q ?? "").toLowerCase();
  const list = all.filter((e) =>
    [e.title, e.description, e.organizer, e.venue, e.projects?.name, e.event_categories.name].join(" ").toLowerCase().includes(q)
    && (!p.category || e.event_categories.name === p.category)
    && (!p.date || (!!e.start_date && e.start_date <= p.date && last(e) >= p.date))
    && (p.show === "all" || !!p.date || (last(e) >= today() && e.status !== "archived"))
    && (p.show !== "deadlines" || !!e.deadline_type));
  if (p.sort === "recent") list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (p.sort === "popular") {
    const { data } = await (await db()).rpc("registration_counts");
    const n = new Map((data as { event_id: string; n: number }[] | null)?.map((r) => [r.event_id, r.n]));
    list.sort((a, b) => (n.get(b.id) ?? 0) - (n.get(a.id) ?? 0));
  }
  const c = "rounded-lg border border-current/20 bg-[var(--bg)] px-3 py-2";
  return (
    <div className="max-w-3xl">
      <div className="flex justify-between"><h1 className="font-display text-3xl font-bold">All events</h1>
        <Link href="/events/new" className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black">Create event</Link></div>
      <form className="my-4 flex flex-wrap gap-2">
        <input className={c} name="q" defaultValue={p.q} placeholder="Search events or projects" aria-label="Search" />
        <select className={c} name="category" defaultValue={p.category} aria-label="Category"><option value="">All categories</option>
          {[...new Set(all.map((e) => e.event_categories.name))].map((n) => <option key={n}>{n}</option>)}</select>
        <input className={c} type="date" name="date" defaultValue={p.date} aria-label="Date" />
        <select className={c} name="show" defaultValue={p.show} aria-label="Show"><option value="">Upcoming</option><option value="deadlines">Deadlines</option><option value="all">All, including past</option></select>
        <select className={c} name="sort" defaultValue={p.sort} aria-label="Sort"><option value="">By date</option><option value="recent">Recently added</option><option value="popular">Most registrations</option></select>
        <button className={c}>Search</button>
      </form>
      <ul>{list.map((e) => <li key={e.id} className="border-b border-current/10 py-3">
        <Link href={`/events/${e.id}`} className="font-semibold">{e.title}</Link>
        <p className="text-sm opacity-75"><span style={{ color: e.event_categories.color }}>● </span>{e.event_categories.name}, {when(e)}{e.status !== "published" && ` (${e.status})`}</p></li>)}</ul>
      {!list.length && <p>No events match. Try fewer filters.</p>}
    </div>
  );
}
