export type EventStatus = "upcoming" | "ongoing" | "submitted" | "completed" | "cancelled" | "postponed";

export type EventStatusSource = {
  event_status: EventStatus;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
};

export const eventStatusLabels: Record<EventStatus, string> = {
  upcoming: "Upcoming",
  ongoing: "Ongoing",
  submitted: "Submitted",
  completed: "Completed",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export function getEventStatus(event: EventStatusSource, now = new Date()): EventStatus {
  if (event.event_status !== "upcoming" || !event.start_date) return event.event_status;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  const localNow = `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}`;
  const startsAt = `${event.start_date}T${event.start_time?.slice(0, 8) ?? "00:00:00"}`;
  const endsAt = `${event.end_date ?? event.start_date}T${event.end_time?.slice(0, 8) ?? "23:59:59"}`;

  return localNow >= startsAt && localNow <= endsAt ? "ongoing" : "upcoming";
}
