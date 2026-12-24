import { db } from "@/lib/supabase";
import { markRead } from "./actions";

export default async function Page() {
  const supabase = await db();
  const [list, admin, logs] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.rpc("is_admin"),
    supabase.from("notification_logs").select("id,delivery_status,notification_type,scheduled_date,error_message,events(title)").order("scheduled_date", { ascending: false }).limit(50),
  ]);
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-bold">Notifications</h1>
      <form action={markRead.bind(null, null, null)}><button className="my-3 underline">Mark all as read</button></form>
      <ul>{list.data?.map((n) => <li key={n.id} className="border-b border-current/10 py-2">
        <form action={markRead.bind(null, n.id, n.link)}><button className={`text-left ${n.read_at ? "opacity-60" : "font-semibold"}`}>{n.message}</button></form>
        <p className="text-xs opacity-60">{new Date(n.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}</p></li>)}</ul>
      {!list.data?.length && <p>No notifications yet.</p>}
      {admin.data && <details className="mt-6"><summary className="cursor-pointer underline">Email delivery log</summary>
        <ul className="text-sm">{logs.data?.map((l) => <li key={l.id}>{l.scheduled_date} {(l.events as unknown as { title: string })?.title}, {l.notification_type}: {l.delivery_status} {l.error_message}</li>)}</ul></details>}
    </div>
  );
}
