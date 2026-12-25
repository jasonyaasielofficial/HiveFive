import { Bell, CheckCheck } from "lucide-react";
import { db } from "@/lib/supabase";
import { markRead } from "./actions";

export default async function Page() {
  const supabase = await db();
  const [list, admin, logs] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.rpc("is_admin"),
    supabase
      .from("notification_logs")
      .select("id,delivery_status,notification_type,scheduled_date,error_message,events(title)")
      .order("scheduled_date", { ascending: false })
      .limit(50),
  ]);

  return (
    <div className="max-w-3xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Reminders, project updates, and announcements.</p>
        </div>
        {!!list.data?.length && (
          <form action={markRead.bind(null, null, null)}>
            <button className="hf-btn-secondary">
              <CheckCheck size={16} />
              Mark all as read
            </button>
          </form>
        )}
      </header>

      {list.data?.length ? (
        <ul className="space-y-2">
          {list.data.map((n) => (
            <li
              key={n.id}
              className={`hf-card p-4 transition ${
                n.read_at ? "opacity-75" : "border-amber-400/50 bg-amber-400/[0.04]"
              }`}
            >
              <form action={markRead.bind(null, n.id, n.link)} className="flex items-start gap-3">
                <Bell
                  size={16}
                  className={`mt-1 shrink-0 ${n.read_at ? "text-[var(--muted)]" : "text-amber-500"}`}
                />
                <div className="min-w-0 flex-1">
                  <button className={`text-left text-sm sm:text-[15px] ${n.read_at ? "" : "font-semibold"}`}>
                    {n.message}
                  </button>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {new Date(n.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
                  </p>
                </div>
                {!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />}
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hf-card p-8 text-center text-sm text-[var(--muted)]">No notifications yet.</div>
      )}

      {admin.data && (
        <details className="hf-card p-5 sm:p-6">
          <summary className="font-display cursor-pointer text-lg font-bold">Email delivery log</summary>
          <ul className="mt-3 divide-y divide-[var(--line)] text-sm">
            {logs.data?.map((l) => (
              <li key={l.id} className="py-2 first:pt-0 last:pb-0">
                <span className="font-medium">{l.scheduled_date}</span> ·{" "}
                {(l.events as unknown as { title: string })?.title}, {l.notification_type}:{" "}
                <span className={l.delivery_status === "failed" ? "font-semibold text-red-500" : "text-[var(--muted)]"}>
                  {l.delivery_status}
                </span>{" "}
                {l.error_message}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
