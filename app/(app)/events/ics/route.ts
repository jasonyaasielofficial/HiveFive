import { addDays, allEvents, type Ev } from "@/lib/events";

const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const day = (d: string) => d.replace(/-/g, "");
const utc = (d: string, t: string, plus = 0) => new Date(Date.parse(`${d}T${t}+05:30`) + plus).toISOString().replace(/[-:]|\.\d+/g, "");

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const events = (await allEvents()).filter((e) => e.start_date && (id ? e.id === id : e.status === "published"));
  const item = (e: Ev) => {
    const s = e.start_date!, end = e.end_date ?? s;
    return ["BEGIN:VEVENT", `UID:${e.id}@hivefive`, `DTSTAMP:${utc(s, "00:00:00")}`,
      ...(e.start_time
        ? [`DTSTART:${utc(s, e.start_time)}`, `DTEND:${e.end_time ? utc(end, e.end_time) : utc(end, e.start_time, 3600000)}`]
        : [`DTSTART;VALUE=DATE:${day(s)}`, `DTEND;VALUE=DATE:${day(addDays(end, 1))}`]),
      `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.venue ?? "")}`, `DESCRIPTION:${esc(e.description ?? "")}`,
      `STATUS:${e.status === "cancelled" ? "CANCELLED" : "CONFIRMED"}`, "END:VEVENT"];
  };
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HiveFive//EN", ...events.flatMap(item), "END:VCALENDAR"].join("\r\n");
  return new Response(body, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="hivefive.ics"' } });
}
