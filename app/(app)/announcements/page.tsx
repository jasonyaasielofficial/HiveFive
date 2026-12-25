import { Megaphone, Send, Trash2 } from "lucide-react";
import { db } from "@/lib/supabase";
import { announce, deleteAnnouncement } from "../extra-actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await db();
  const [list, admin] = await Promise.all([
    s.from("announcements").select("*").order("created_at", { ascending: false }),
    s.rpc("is_admin"),
  ]);
  const { msg } = await searchParams;

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Announcements</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Important updates from the HiveFive team.</p>
      </header>

      {msg && (
        <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-medium">
          {msg}
        </p>
      )}

      {admin.data && (
        <form action={announce} className="hf-card space-y-3 p-5">
          <h2 className="font-display text-base font-bold">Publish announcement</h2>
          <input className="hf-input" name="title" placeholder="Title" aria-label="Title" required />
          <textarea className="hf-input" name="body" rows={3} placeholder="Write your message..." aria-label="Message" required />
          <button type="submit" className="hf-btn-primary">
            <Send size={15} />
            Publish
          </button>
        </form>
      )}

      {list.data?.length ? (
        <div className="space-y-3">
          {list.data.map((a) => (
            <article key={a.id} className="hf-card space-y-2 p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display flex items-center gap-2 text-lg font-bold">
                  <Megaphone size={17} className="shrink-0 text-amber-500" />
                  {a.title}
                </h2>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-[var(--card-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                    {a.created_at.slice(0, 10)}
                  </span>
                  {admin.data && (
                    <form action={deleteAnnouncement.bind(null, a.id)}>
                      <button className="hf-btn-danger py-1 text-xs" aria-label={`Delete ${a.title}`}>
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </form>
                  )}
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg)]/90">{a.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="hf-card p-8 text-center text-sm text-[var(--muted)]">No announcements yet.</div>
      )}
    </div>
  );
}
