import Link from "next/link";
import { Calendar, FolderKanban, Ticket } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { allEvents, getEventStatus } from "@/lib/events";
import { saveProfile } from "../extra-actions";
import EventStatusBadge from "../events/status-badge";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const [s, u] = await Promise.all([db(), getUser()]);
  const user = u!;
  const [{ data: p }, events] = await Promise.all([
    s.from("profiles").select("*").eq("id", user.id).single(),
    allEvents(),
  ]);
  const { msg } = await searchParams;
  const myEvents = events.filter((e) => e.created_by === user.id);

  const initials = (p?.full_name || "HF")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((x: string) => x[0]?.toUpperCase())
    .join("");

  const field = (name: string, label: string, required = false) => (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      <input className="hf-input" name={name} defaultValue={p?.[name] ?? ""} required={required} />
    </label>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Profile</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Manage your personal details and view your activity.</p>
      </header>

      {msg && (
        <p role="status" className="rounded-xl border border-[var(--accent)]/40 bg-[var(--soft)] px-4 py-3 text-sm font-medium text-[var(--soft-fg)]">
          {msg}
        </p>
      )}

      <div className="hf-card flex flex-wrap items-center gap-4 p-5 sm:p-6">
        {p?.avatar_url ? (
          <img src={p.avatar_url} alt="Your profile picture" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--soft)] text-lg font-bold text-[var(--soft-fg)]">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-display truncate text-xl font-bold">{p?.full_name || "Unnamed member"}</h2>
          <p className="truncate text-sm text-[var(--muted)]">{user.email}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Joined {p?.created_at.slice(0, 10)} · <span className="capitalize">{p?.status}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/projects" className="hf-btn-secondary">
            <FolderKanban size={15} />
            My projects
          </Link>
          <Link href="/registrations" className="hf-btn-secondary">
            <Ticket size={15} />
            Registrations
          </Link>
        </div>
      </div>

      <form action={saveProfile} className="hf-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">Edit details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">{field("full_name", "Full name", true)}</div>
          {field("phone", "Phone")}
          {field("batch", "Batch")}
          <label className="block space-y-1.5 text-sm font-medium sm:col-span-2">
            <span>Profile picture (up to 2 MB)</span>
            <input type="file" name="avatar" accept="image/png,image/jpeg,image/webp" className="block w-full text-sm" />
          </label>
        </div>
        <button type="submit" className="hf-btn-primary">
          Save profile
        </button>
      </form>

      <section className="hf-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold">
          <Calendar size={18} className="text-[var(--accent)]" />
          Events I created ({myEvents.length})
        </h2>
        {myEvents.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {myEvents.map((e) => (
              <li key={e.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link className="font-medium hover:text-[var(--accent)] hover:underline" href={`/events/${e.id}`}>
                    {e.title}
                  </Link>
                  <EventStatusBadge status={getEventStatus(e)} event={e} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">You haven’t created any events yet.</p>
        )}
      </section>
    </div>
  );
}
