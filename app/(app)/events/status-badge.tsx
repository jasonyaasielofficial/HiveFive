"use client";

import { useEffect, useState } from "react";
import { eventStatusLabels, getEventStatus, type EventStatus, type EventStatusSource } from "@/lib/event-status";

const styles: Record<EventStatus, string> = {
  upcoming: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  ongoing: "bg-green-500/15 text-green-700 dark:text-green-300",
  submitted: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  completed: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-300",
  postponed: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
};

export default function EventStatusBadge({
  status,
  className = "",
  event,
}: {
  status: EventStatus;
  className?: string;
  event?: EventStatusSource;
}) {
  const [currentStatus, setCurrentStatus] = useState(status);
  useEffect(() => {
    if (!event) {
      setCurrentStatus(status);
      return;
    }
    if (event.event_status !== "upcoming") {
      setCurrentStatus(event.event_status);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const updateStatus = () => {
      const nextStatus = getEventStatus(event);
      setCurrentStatus(nextStatus);
      const boundaryDate = nextStatus === "ongoing" ? event.end_date ?? event.start_date : event.start_date;
      if (!boundaryDate) return;
      const boundaryTime = nextStatus === "ongoing" ? event.end_time ?? "23:59:59" : event.start_time ?? "00:00:00";
      const delay = Date.parse(`${boundaryDate}T${boundaryTime.slice(0, 8)}+05:30`) - Date.now() + 50;
      if (delay > 0) timer = setTimeout(updateStatus, Math.min(delay, 86400000));
    };
    updateStatus();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [status, event?.event_status, event?.start_date, event?.end_date, event?.start_time, event?.end_time]);

  return (
    <span
      aria-label={`Event status: ${eventStatusLabels[currentStatus]}`}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[currentStatus]} ${className}`}
    >
      {eventStatusLabels[currentStatus]}
    </span>
  );
}
