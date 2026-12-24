import { db } from "@/lib/supabase";
import { announce } from "../extra-actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await db();
  const [list, admin] = await Promise.all([s.from("announcements").select("*").order("created_at", { ascending: false }), s.rpc("is_admin")]);
  const c = "block w-full rounded-lg border border-current/20 bg-transparent px-3 py-2";
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-display text-3xl font-bold">Announcements</h1>
      <p role="status">{(await searchParams).msg}</p>
      {admin.data && <form action={announce} className="space-y-2"><input className={c} name="title" placeholder="Title" aria-label="Title" required />
        <textarea className={c} name="body" placeholder="Message" aria-label="Message" required /><button className="underline">Publish</button></form>}
      {list.data?.map((a) => <article key={a.id}><h2 className="font-bold">{a.title}</h2><p className="whitespace-pre-wrap">{a.body}</p><p className="text-xs opacity-60">{a.created_at.slice(0, 10)}</p></article>)}
      {!list.data?.length && <p>No announcements yet.</p>}
    </div>
  );
}
