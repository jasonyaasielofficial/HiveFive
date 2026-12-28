import { createClient } from "@supabase/supabase-js";

export const maxDuration = 300;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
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
  const { data, error } = await db.rpc("queue_reminders");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  let sent = 0, failed = 0;
  for (const r of data) {
    const left = r.days_left === 0 ? "Today" : r.days_left === 1 ? "1 day left" : `${r.days_left} days left`;
    const link = `${process.env.NEXT_PUBLIC_SITE_URL}/events/${r.event_id}`;
    const time = eventTime(r.at);
    let problem: string | null = null;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": r.log_id },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: r.email, subject: `HiveFive: ${r.title} (${left})`,
          html: `<h2 style="color:#2b1d45">HiveFive</h2><h3>${esc(r.title)}</h3><p><b>${r.due}${time ? ` at ${time}` : ""} (Sri Lanka time). ${left}.</b></p>
<p>${esc(r.description ?? "")}</p>${r.project ? `<p>Project: ${esc(r.project)}</p>` : ""}${r.venue ? `<p>Venue: ${esc(r.venue)}</p>` : ""}
<p><a href="${link}" style="background:#fbbf24;color:#000;padding:10px 18px;border-radius:8px">View event</a></p><p>${link}</p>` }),
      });
      if (!res.ok) problem = `${res.status} ${await res.text()}`.slice(0, 500);
    } catch (e) { problem = String(e); }
    await db.from("notification_logs").update({ delivery_status: problem ? "failed" : "sent",
      sent_at: problem ? null : new Date().toISOString(), error_message: problem }).eq("id", r.log_id);
    if (problem) failed++; else sent++;
    await new Promise((done) => setTimeout(done, 550));
  }
  return Response.json({ sent, failed });
}
