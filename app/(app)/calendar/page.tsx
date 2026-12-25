import Link from "next/link";
import { db } from "@/lib/supabase";
import { addDays, allEvents, last, today, type Ev } from "@/lib/events";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const view = p.view ?? "month", date = /^\d{4}-\d\d-\d\d$/.test(p.date ?? "") ? p.date! : today(), filter = p.filter ?? "";
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [all, mem, reg] = await Promise.all([allEvents(),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered")]);
  const events = all.filter((e) => e.status === "published" && (!filter
    || (filter === "projects" ? mem.data?.some((m) => m.project_id === e.project_id)
      : filter === "registered" ? reg.data?.some((r) => r.event_id === e.id) : e.event_categories.name === filter)));
  const month = date.slice(0, 7);
  const monday = (d: string) => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));
  const start = view === "month" ? monday(`${month}-01`) : view === "week" ? monday(date) : date;
  const days = Array.from({ length: view === "month" ? 42 : view === "week" ? 7 : 1 }, (_, i) => addDays(start, i));
  const url = (o: Record<string, string>) => `/calendar?${new URLSearchParams({ view, date, filter, ...o })}`;
  const step = (n: number) => view === "month" ? addDays(`${month}-15`, n * 30) : addDays(date, n * (view === "week" ? 7 : 1));
  const shiftYear = (n: number) => {
    const [year, month, day] = date.split("-").map(Number);
    const nextYear = year + n;
    const lastDay = new Date(Date.UTC(nextYear, month, 0)).getUTCDate();
    return `${nextYear}-${String(month).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
  };
  const chip = (e: Ev) => <Link key={e.id} href={`/events/${e.id}`} title={e.title} className="mt-1 block truncate border-l-4 pl-1 text-xs" style={{ borderColor: e.event_categories.color }}>{e.title}</Link>;
  return (
    <div>
      <h1 className="font-display text-3xl font-bold">{new Date(date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}</h1>
      <nav className="my-3 flex flex-wrap gap-3 text-sm">
        {view !== "agenda" && <>
          <Link href={url({ date: shiftYear(-1) })}>← Previous year</Link>
          <Link href={url({ date: step(-1) })}>← Previous</Link>
          <Link href={url({ date: today() })}>Today</Link>
          <Link href={url({ date: step(1) })}>Next →</Link>
          <Link href={url({ date: shiftYear(1) })}>Next year →</Link>
        </>}
        {["month","week","day","agenda"].map((v) => <Link key={v} href={url({ view: v })} className={v === view ? "font-bold underline" : ""}>{v}</Link>)}
        <a href="/events/ics">Export all (.ics)</a>
      </nav>
      <nav className="mb-3 flex flex-wrap gap-3 text-sm">
        {[["","All"],["Examinations","Examinations"],["Competitions","Competitions"],["Workshops","Workshops"],["Academic Activities","Academic"],["projects","My projects"],["registered","Registered"]]
          .map(([v, l]) => <Link key={l} href={url({ filter: v })} className={v === filter ? "font-bold underline" : ""}>{l}</Link>)}
      </nav>
      {view === "agenda"
        ? <ul>{events.filter((e) => e.start_date && last(e) >= today()).map((e) => <li key={e.id} className="py-1"><span className="text-sm">{e.start_date}</span>{chip(e)}</li>)}</ul>
        : <div className="overflow-x-auto"><div className={`grid gap-px ${view === "day" ? "" : "min-w-[640px] grid-cols-7"}`}>
          {days.map((d) => <div key={d} className={`min-h-24 min-w-0 border border-current/10 p-1 ${view === "month" && !d.startsWith(month) ? "opacity-40" : ""}`}>
            <span className={`text-sm ${d === today() ? "rounded bg-amber-400 px-1 text-black" : ""}`}>{new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" })}</span>
            {events.filter((e) => e.start_date && e.start_date <= d && last(e) >= d).map(chip)}</div>)}
        </div></div>}
      {events.some((e) => !e.start_date) && <><h2 className="font-display mt-4 font-bold">Tentative</h2>
        {events.filter((e) => !e.start_date).map((e) => <div key={e.id}><span className="text-sm">{e.date_label}</span>{chip(e)}</div>)}</>}
    </div>
  );
}
