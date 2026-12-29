import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { deleteNotification, markNotificationRead, markRead, respondToInvite } from "./actions";
import LinkifiedText from "../linkified-text";

export default async function Page() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [list, admin, logs, anns, invitedMem] = await Promise.all([
    supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.rpc("is_admin"),
    supabase
      .from("notification_logs")
      .select("id,delivery_status,notification_type,scheduled_date,error_message,events(title)")
      .order("scheduled_date", { ascending: false })
      .limit(50),
    supabase.from("announcements").select("title,body").order("created_at", { ascending: false }).limit(25),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "invited"),
  ]);

  const invitedIds = new Set((invitedMem.data ?? []).map((m) => m.project_id));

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
        <ul className="space-y-2.5">
          {list.data.map((n) => {
            const matchedAnn = n.type === "announcement" ? anns.data?.find((a) => a.title === n.message) : undefined;
            const isRead = !!n.read_at;
            const inviteProjectId =
              n.type === "membership" && n.link?.startsWith("/projects/")
                ? n.link.replace("/projects/", "")
                : null;
            const isPendingInvite = !!(inviteProjectId && invitedIds.has(inviteProjectId));

            return (
              <li
                key={n.id}
                className={`hf-card p-4 transition ${
                  isRead ? "opacity-80" : "border-[var(--accent)]/50 bg-[var(--soft)]/40"
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Bell
                      size={16}
                      className={`mt-1 shrink-0 ${isRead ? "text-[var(--muted)]" : "text-[var(--accent)]"}`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <form action={markRead.bind(null, n.id, n.link)}>
                        <button className={`text-left text-sm sm:text-[15px] ${isRead ? "" : "font-semibold"}`}>
                          {n.message}
                        </button>
                      </form>
                      {matchedAnn?.body && (
                        <p className="whitespace-pre-wrap text-sm text-[var(--muted)]">
                          <LinkifiedText text={matchedAnn.body} />
                        </p>
                      )}
                      <p className="text-xs text-[var(--muted)]">
                        {new Date(n.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 pl-7 sm:pl-0">
                    {isPendingInvite && inviteProjectId ? (
                      <>
                        <form action={respondToInvite.bind(null, inviteProjectId, n.id, true, "/notifications")}>
                          <button type="submit" className="hf-btn-primary py-1.5 text-xs">
                            <Check size={14} />
                            Accept invite
                          </button>
                        </form>
                        <form action={respondToInvite.bind(null, inviteProjectId, n.id, false, "/notifications")}>
                          <button type="submit" className="hf-btn-danger py-1.5 text-xs">
                            <Trash2 size={14} />
                            Decline
                          </button>
                        </form>
                      </>
                    ) : (
                      <>
                        <form action={markNotificationRead.bind(null, n.id)}>
                          <button
                            type="submit"
                            disabled={isRead}
                            className={`hf-btn-secondary py-1.5 text-xs ${isRead ? "cursor-default opacity-60" : ""}`}
                          >
                            <Check size={14} className={isRead ? "text-emerald-500" : ""} />
                            {isRead ? "Read" : "Mark read"}
                          </button>
                        </form>
                        <form action={deleteNotification.bind(null, n.id)}>
                          <button
                            type="submit"
                            className="hf-btn-danger py-1.5 text-xs"
                            aria-label={`Delete notification ${n.message}`}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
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
