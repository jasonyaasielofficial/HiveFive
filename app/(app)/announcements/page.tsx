import Link from "next/link";
import { FolderKanban, Megaphone, Send, Trash2, User } from "lucide-react";
import { db } from "@/lib/supabase";
import { announce, deleteAnnouncement } from "../extra-actions";
import LinkifiedText from "../linkified-text";

type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  author_id: string | null;
  project_id: string | null;
  created_at: string;
  projects: { name: string } | null;
};

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await db();
  const [list, admin, people, projects] = await Promise.all([
    s.from("announcements").select("*, projects(name)").order("created_at", { ascending: false }),
    s.rpc("is_admin"),
    s.from("member_directory").select("id,full_name"),
    s.from("projects").select("id,name").order("name"),
  ]);
  const { msg } = await searchParams;
  let rows = (list.data ?? []) as unknown as AnnouncementRow[];
  if (list.error) {
    const fallback = await s.from("announcements").select("*").order("created_at", { ascending: false });
    rows = (fallback.data ?? []) as unknown as AnnouncementRow[];
  }
  const authorName = (id: string | null) =>
    people.data?.find((p) => p.id === id)?.full_name || "HiveFive Team";

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Announcements</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Important updates and notices from the HiveFive team.</p>
      </header>

      {msg && (
        <p role="status" className="rounded-xl border border-[var(--accent)]/40 bg-[var(--soft)] px-4 py-3 text-sm font-medium text-[var(--soft-fg)]">
          {msg}
        </p>
      )}

      {admin.data && (
        <form action={announce} className="hf-card space-y-3 p-5">
          <h2 className="font-display text-base font-bold">Publish announcement</h2>
          <label className="block space-y-1 text-xs font-medium text-[var(--muted)]">
            <span>Audience</span>
            <select name="project_id" aria-label="Target audience" className="hf-input">
              <option value="">All members (Global)</option>
              {(projects.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  Project: {p.name}
                </option>
              ))}
            </select>
          </label>
          <input className="hf-input" name="title" placeholder="Title" aria-label="Title" required />
          <textarea
            className="hf-input"
            name="body"
            rows={3}
            placeholder="Write your message..."
            aria-label="Message"
            required
          />
          <button type="submit" className="hf-btn-primary">
            <Send size={15} />
            Publish
          </button>
        </form>
      )}

      {rows.length ? (
        <div className="space-y-3">
          {rows.map((a) => {
            const isImportant = /important|urgent|deadline|mandatory|exam/i.test(`${a.title} ${a.body}`);
            return (
              <article
                key={a.id}
                className={`hf-card space-y-2.5 p-5 ${isImportant ? "border-[var(--accent)]/50 bg-[var(--soft)]/40" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Megaphone size={17} className="shrink-0 text-[var(--accent)]" />
                    <h2 className="font-display text-lg font-bold">{a.title}</h2>
                    {a.project_id && a.projects?.name && (
                      <Link
                        href={`/projects/${a.project_id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
                      >
                        <FolderKanban size={11} className="text-[var(--accent)]" />
                        {a.projects.name}
                      </Link>
                    )}
                    {isImportant && (
                      <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                        Important
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-[var(--card-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--muted)]">
                      {a.created_at.slice(0, 10)}
                    </span>
                    {admin.data && (
                      <details className="relative">
                        <summary className="hf-btn-danger list-none py-1 text-xs">
                          <Trash2 size={13} />
                          Delete
                        </summary>
                        <div className="hf-card absolute left-0 z-20 mt-1.5 w-52 max-w-[calc(100vw-3rem)] space-y-2 p-3 shadow-lg sm:left-auto sm:right-0">
                          <p className="text-xs text-[var(--muted)]">Delete this announcement permanently?</p>
                          <form action={deleteAnnouncement.bind(null, a.id, "/announcements")}>
                            <button type="submit" className="hf-btn-danger w-full py-1 text-xs">
                              Confirm delete
                            </button>
                          </form>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
                <p className="min-w-0 break-words whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg)]/90">
                  <LinkifiedText text={a.body} />
                </p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                  <User size={12} />
                  <span>Posted by {authorName(a.author_id)}</span>
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="hf-card p-8 text-center text-sm text-[var(--muted)]">No announcements yet.</div>
      )}
    </div>
  );
}
