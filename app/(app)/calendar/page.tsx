import Link from "next/link";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { addDays, allEvents, getEventStatus, last, today, type Ev } from "@/lib/events";
import EventStatusBadge from "../events/status-badge";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const view = p.view ?? "month";
  const date = /^\d{4}-\d\d-\d\d$/.test(p.date ?? "") ? p.date! : today();
  const filter = p.filter ?? "";
  const projectFilter = p.project ?? "";

  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [all, mem, reg, projectsList] = await Promise.all([
    allEvents(),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered"),
    supabase.from("projects").select("id,name").order("name"),
  ]);

  const events = all.filter(
    (e) =>
      e.status === "published" &&
      (!projectFilter || e.project_id === projectFilter) &&
      (!filter ||
        (filter === "projects"
          ? mem.data?.some((m) => m.project_id === e.project_id)
          : filter === "registered"
            ? reg.data?.some((r) => r.event_id === e.id)
            : e.event_categories.name === filter))
  );

  const month = date.slice(0, 7);
  const monday = (d: string) => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));
  const start = view === "month" ? monday(`${month}-01`) : view === "week" ? monday(date) : date;
  const days = Array.from({ length: view === "month" ? 42 : view === "week" ? 7 : 1 }, (_, i) => addDays(start, i));
  const url = (o: Record<string, string>) =>
    `/calendar?${new URLSearchParams({ view, date, filter, project: projectFilter, ...o })}`;
  const step = (n: number) =>
    view === "month" ? addDays(`${month}-15`, n * 30) : addDays(date, n * (view === "week" ? 7 : 1));
  const shiftYear = (n: number) => {
    const [year, m, d] = date.split("-").map(Number);
    const nextYear = year + n;
    const lastDay = new Date(Date.UTC(nextYear, m, 0)).getUTCDate();
    return `${nextYear}-${String(m).padStart(2, "0")}-${String(Math.min(d, lastDay)).padStart(2, "0")}`;
  };

  const chip = (e: Ev, dayStr?: string) => {
    const isMulti = !!(e.end_date && e.end_date !== e.start_date);
    const isStart = dayStr && e.start_date === dayStr;
    const isEnd = dayStr && e.end_date === dayStr;
    const prefix = isMulti && dayStr ? (isStart ? "▶ " : isEnd ? "◀ " : "↔ ") : "";

    return (
      <Link
        key={e.id}
        href={`/events/${e.id}`}
        title={`${e.title}${isMulti ? ` (${e.start_date} → ${e.end_date})` : ""}`}
        className="mt-1 flex min-w-0 items-center gap-1 rounded-r border-l-4 bg-[var(--card-muted)] px-1.5 py-0.5 text-[11px] font-medium transition hover:brightness-95"
        style={{ borderColor: e.event_categories.color }}
      >
        <span className="truncate">{prefix}{e.title}</span>
        <EventStatusBadge status={getEventStatus(e)} event={e} className="shrink-0 px-1.5 py-0 text-[9px]" />
      </Link>
    );
  };

  const monthTitle = new Date(date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const agendaEvents = events.filter((e) => e.start_date && last(e) >= today());
  const tentativeEvents = events.filter((e) => !e.start_date);
  const todayStr = today();
  const monthDeadlines = events.filter((e) => e.deadline_type && e.start_date && last(e) >= todayStr);
  const regCount = events.filter((e) => reg.data?.some((r) => r.event_id === e.id)).length;
  const daysUntil = (d: string) => Math.round((Date.parse(d) - Date.parse(todayStr)) / 86400000);

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{monthTitle}</h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">Browse published events across views, categories, and projects.</p>
        </div>
        <a href="/events/ics" className="hf-btn-secondary self-start sm:self-auto">
          <Download size={15} />
          Export all (.ics)
        </a>
      </header>

      {/* Bento Calendar Summary */}
      <section aria-label="Calendar summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="hf-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[var(--muted)]">Published in view</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{events.length}</p>
          </div>
          <span className="hex grid h-10 w-12 place-items-center bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)]">
            {agendaEvents.length}
          </span>
        </div>
        <div className="hf-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[var(--muted)]">Active Deadlines</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{monthDeadlines.length}</p>
          </div>
          <span className="rounded-full bg-[var(--soft)] px-2.5 py-1 text-xs font-semibold text-[var(--soft-fg)]">
            {monthDeadlines[0]
              ? `${Math.max(0, daysUntil((monthDeadlines[0].deadline_type && monthDeadlines[0].end_date) || monthDeadlines[0].start_date || todayStr))}d nearest`
              : "All clear"}
          </span>
        </div>
        <div className="hf-card flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium text-[var(--muted)]">Your Registrations</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{regCount}</p>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Confirmed
          </span>
        </div>
      </section>

      <div className="hf-card space-y-3 p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {view !== "agenda" ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Link href={url({ date: shiftYear(-1) })} className="hf-btn-secondary px-2.5 py-1.5 text-xs" title="Previous year" aria-label="Previous year">
                <ChevronsLeft size={15} />
              </Link>
              <Link href={url({ date: step(-1) })} className="hf-btn-secondary px-2.5 py-1.5 text-xs" title="Previous" aria-label="Previous">
                <ChevronLeft size={15} />
              </Link>
              <Link href={url({ date: today() })} className="hf-btn-secondary px-3 py-1.5 text-xs font-semibold">
                Today
              </Link>
              <Link href={url({ date: step(1) })} className="hf-btn-secondary px-2.5 py-1.5 text-xs" title="Next" aria-label="Next">
                <ChevronRight size={15} />
              </Link>
              <Link href={url({ date: shiftYear(1) })} className="hf-btn-secondary px-2.5 py-1.5 text-xs" title="Next year" aria-label="Next year">
                <ChevronsRight size={15} />
              </Link>
            </div>
          ) : (
            <span className="text-sm font-medium text-[var(--muted)]">Upcoming schedule</span>
          )}

          <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--card-muted)] p-1">
            {["month", "week", "day", "agenda"].map((v) => (
              <Link
                key={v}
                href={url({ view: v })}
                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                  v === view ? "bg-[var(--card)] text-[var(--fg)] shadow-xs" : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {v}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Calendar category filters" className="flex flex-wrap gap-1.5">
            {[
              ["", "All"],
              ["Examinations", "Examinations"],
              ["Competitions", "Competitions"],
              ["Workshops", "Workshops"],
              ["Academic Activities", "Academic"],
              ["projects", "My projects"],
              ["registered", "Registered"],
            ].map(([v, l]) => (
              <Link
                key={l}
                href={url({ filter: v })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  v === filter
                    ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                    : "border border-[var(--line)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {l}
              </Link>
            ))}
          </nav>

          {!!projectsList.data?.length && (
            <form method="get" action="/calendar" className="flex items-center gap-2">
              <input type="hidden" name="view" value={view} />
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="filter" value={filter} />
              <select
                name="project"
                defaultValue={projectFilter}
                aria-label="Filter by project"
                className="hf-input w-auto py-1 text-xs"
              >
                <option value="">All projects</option>
                {projectsList.data.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="hf-btn-secondary py-1 text-xs">
                Filter
              </button>
            </form>
          )}
        </div>
      </div>

      {view === "agenda" ? (
        <div className="hf-card divide-y divide-[var(--line)] overflow-hidden">
          {agendaEvents.length ? (
            agendaEvents.map((e) => (
              <Link
                key={e.id}
                href={`/events/${e.id}`}
                className="flex flex-col gap-1 px-4 py-3 transition hover:bg-[var(--card-muted)]/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
                  <span className="truncate font-semibold">{e.title}</span>
                  {e.projects?.name && (
                    <span className="shrink-0 rounded-full bg-[var(--card-muted)] px-2 py-0.5 text-[11px] text-[var(--muted)]">
                      {e.projects.name}
                    </span>
                  )}
                  <EventStatusBadge status={getEventStatus(e)} event={e} />
                </div>
                  <span className="shrink-0 text-xs text-[var(--muted)] sm:text-sm">
                    {e.start_date}
                    {e.end_date && e.end_date !== e.start_date ? ` → ${e.end_date}` : ""}
                    {e.deadline_type && e.start_date && (
                      <span className="ml-2 rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                        {Math.max(0, daysUntil((e.deadline_type && e.end_date) || e.start_date))}d left
                      </span>
                    )}
                  </span>
              </Link>
            ))
          ) : (
            <p className="p-6 text-center text-sm text-[var(--muted)]">No upcoming events match this filter.</p>
          )}
        </div>
      ) : (
        <div className="hf-card overflow-hidden">
          <div className="overflow-x-auto">
            <div className={`grid ${view === "day" ? "grid-cols-1" : "min-w-[680px] grid-cols-7"} divide-x divide-y divide-[var(--line)]`}>
              {days.map((d) => {
                const isToday = d === todayStr;
                const isSelected = d === date && !isToday;
                const inMonth = view !== "month" || d.startsWith(month);
                const dayEvents = events.filter((e) => e.start_date && e.start_date <= d && last(e) >= d);

                return (
                  <div
                    key={d}
                    className={`min-h-28 min-w-0 p-2 transition-colors ${!inMonth ? "bg-[var(--card-muted)]/40 opacity-50" : ""} ${
                      isToday ? "bg-[var(--soft)]" : isSelected ? "bg-[var(--soft)]/50 ring-1 ring-inset ring-[var(--accent)]/50" : ""
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <Link
                        href={url({ date: d })}
                        className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold transition ${
                          isToday
                            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                            : isSelected
                              ? "bg-[var(--soft)] text-[var(--soft-fg)]"
                              : "text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {new Date(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" })}
                      </Link>
                    </div>
                    <div className="space-y-1">{dayEvents.map((e) => chip(e, d))}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tentativeEvents.length > 0 && (
        <section className="hf-card p-5">
          <h2 className="font-display text-lg font-bold">Tentative dates</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {tentativeEvents.map((e) => (
              <Link
                key={e.id}
                href={`/events/${e.id}`}
                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--line)] p-3 transition hover:border-[var(--accent)]/60"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{e.title}</p>
                  <p className="text-xs text-[var(--muted)]">{e.date_label}</p>
                </div>
                <div className="ml-2 flex shrink-0 items-center gap-2">
                  <EventStatusBadge status={getEventStatus(e)} event={e} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
