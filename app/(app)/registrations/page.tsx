import Link from "next/link";
import { ArrowRight, Ticket } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { allEvents, getEventStatus, when } from "@/lib/events";
import EventStatusBadge from "../events/status-badge";

export default async function Page() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [events, reg] = await Promise.all([
    allEvents(),
    supabase.from("event_registrations").select("event_id,status").eq("user_id", uid),
  ]);
  const list = events.filter((e) => reg.data?.some((r) => r.event_id === e.id));

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">My registrations</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Events you have registered for and their current status.</p>
      </header>

      {list.length ? (
        <ul className="space-y-2.5">
          {list.map((e) => {
            const st = e.status === "cancelled" ? "event cancelled" : reg.data!.find((r) => r.event_id === e.id)!.status;
            return (
              <li key={e.id}>
                <Link
                  href={`/events/${e.id}`}
                  className="hf-card group flex items-center justify-between gap-3 p-4 transition hover:border-[var(--accent)]/60"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Ticket size={16} className="shrink-0 text-[var(--accent)]" />
                      <h2 className="font-semibold group-hover:text-[var(--accent)]">{e.title}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          st === "registered"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-500/15 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {st}
                      </span>
                      <EventStatusBadge status={getEventStatus(e)} event={e} />
                    </div>
                    <p className="text-sm text-[var(--muted)]">{when(e)}</p>
                  </div>
                  <ArrowRight size={16} className="shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="hf-card p-8 text-center">
          <p className="font-medium">No registrations yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Browse upcoming events to register for one.</p>
          <Link href="/events" className="hf-btn-primary mt-4">
            Browse events
          </Link>
        </div>
      )}
    </div>
  );
}
