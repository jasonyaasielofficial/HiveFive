import Link from "next/link";
import { db } from "@/lib/supabase";
import { allEvents, when } from "@/lib/events";
export default async function Page() {
  const [events, marks] = await Promise.all([allEvents(), (await db()).from("event_bookmarks").select("event_id")]);
  const list = events.filter((e) => marks.data?.some((m) => m.event_id === e.id));
  return (<div><h1 className="font-display text-3xl font-bold">Bookmarks</h1>
    <ul>{list.map((e) => <li key={e.id} className="py-2"><Link className="underline" href={`/events/${e.id}`}>{e.title}</Link>, {when(e)}</li>)}</ul>
    {!list.length && <p>No bookmarks yet.</p>}</div>);
}
