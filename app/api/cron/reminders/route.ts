import { createClient } from "@supabase/supabase-js";
import { buildEventReminderEmail, sendTransactionalEmail } from "@/lib/email";

export const maxDuration = 300;
const eventTime = (at: string | null) => {
  if (!at) return "";
  const [hour, minute] = at.slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "";
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
};

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: codingNotifications, error: codingError } = await db.rpc("queue_coding_deadline_notifications");
  const { data, error } = await db.rpc("queue_reminders");
  if (error) {
    return Response.json({ error: error.message, codingError: codingError?.message ?? null }, { status: 500 });
  }
  let sent = 0, failed = 0;
  for (const r of data) {
    const left = r.days_left === 0 ? "Today" : r.days_left === 1 ? "1 day left" : `${r.days_left} days left`;
    const link = `${process.env.NEXT_PUBLIC_SITE_URL}/events/${r.event_id}`;
    const time = eventTime(r.at);
    let problem: string | null = null;
    try {
      await sendTransactionalEmail({
        to: r.email,
        subject: `HiveFive: ${r.title} (${left})`,
        html: buildEventReminderEmail({
          title: r.title,
          description: r.description,
          dueDate: r.due,
          time,
          daysLeft: left,
          project: r.project,
          venue: r.venue,
          eventUrl: link,
        }),
      });
    } catch (e) { problem = String(e); }
    await db.from("notification_logs").update({ delivery_status: problem ? "failed" : "sent",
      sent_at: problem ? null : new Date().toISOString(), error_message: problem }).eq("id", r.log_id);
    if (problem) failed++; else sent++;
    await new Promise((done) => setTimeout(done, 550));
  }
  if (codingError) {
    return Response.json({ error: codingError.message, sent, failed }, { status: 500 });
  }
  return Response.json({ sent, failed, codingNotifications: codingNotifications ?? 0 });
}
