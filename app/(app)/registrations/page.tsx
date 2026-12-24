import Link from "next/link";
import { db } from "@/lib/supabase";
import { allEvents, when } from "@/lib/events";

export default async function Page() {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [events, reg] = await Promise.all([allEvents(), supabase.from("event_registrations").select("event_id,status").eq("user_id", uid)]);
  const list = events.filter((e) => reg.data?.some((r) => r.event_id === e.id));
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-bold">My registrations</h1>
      <ul>{list.map((e) => <li key={e.id} className="border-b border-current/10 py-3"><Link href={`/events/${e.id}`} className="font-semibold underline">{e.title}</Link>
        <p className="text-sm">{when(e)}, {e.status === "cancelled" ? "event cancelled" : reg.data!.find((r) => r.event_id === e.id)!.status}</p></li>)}</ul>
      {!list.length && <p>You haven’t registered for any events. <Link href="/events" className="underline">Browse events</Link></p>}
    </div>
  );
}
