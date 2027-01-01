import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { db } from "@/lib/supabase";
import { allEvents, getEventStatus, when } from "@/lib/events";
import EventStatusBadge from "../events/status-badge";

export default async function Page() {
  const [events, marks] = await Promise.all([allEvents(), (await db()).from("event_bookmarks").select("event_id")]);
  const list = events.filter((e) => marks.data?.some((m) => m.event_id === e.id));

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Bookmarks</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Events you’ve saved for quick access.</p>
      </header>

      {list.length ? (
        <ul className="space-y-2.5">
          {list.map((e) => (
            <li key={e.id}>
              <Link
                href={`/events/${e.id}`}
                className="hf-card group flex items-center justify-between gap-3 p-4 transition hover:border-[var(--accent)]/60"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Bookmark size={16} className="shrink-0 fill-[var(--accent)] text-[var(--accent)]" />
                    <h2 className="font-semibold group-hover:text-[var(--accent)]">{e.title}</h2>
                  </div>
                  <p className="text-sm text-[var(--muted)]">{when(e)}</p>
                </div>
                <EventStatusBadge status={getEventStatus(e)} event={e} className="shrink-0" />
                <ArrowRight size={16} className="shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hf-card p-8 text-center">
          <p className="font-medium">No bookmarks yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Bookmark any event to keep it handy here.</p>
          <Link href="/events" className="hf-btn-primary mt-4">
            Browse events
          </Link>
        </div>
      )}
    </div>
  );
}
