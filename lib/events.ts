import { cache } from "react";
import { db } from "@/lib/supabase";
import type { EventStatus } from "./event-status";

export { eventStatusLabels, getEventStatus } from "./event-status";
export type { EventStatus } from "./event-status";

export type Ev = {
  id: string;
  title: string;
  description: string | null;
  category_id: number;
  project_id: string | null;
  date_precision: string;
  date_label: string | null;
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue: string | null;
  organizer: string | null;
  registration_url: string | null;
  reference_url: string | null;
  banner_url: string | null;
  deadline_type: string | null;
  status: string;
  event_status: EventStatus;
  status_updated_at: string | null;
  status_updated_by: string | null;
  status_remarks: string | null;
  submitted_at: string | null;
  submission_reference: string | null;
  submission_note: string | null;
  submission_remarks: string | null;
  completed_at: string | null;
  completion_remarks: string | null;
  outcome: string | null;
  evidence_url: string | null;
  requires_registration: boolean;
  registration_limit: number | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  event_categories: { name: string; color: string };
  projects: { name: string } | null;
};

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
export const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
export const last = (e: Ev) => e.end_date ?? e.start_date ?? "9999";
export const when = (e: Ev) =>
  e.start_date
    ? `${e.start_date}${e.end_date && e.end_date !== e.start_date ? ` to ${e.end_date}` : ""} ${e.start_time?.slice(0, 5) ?? ""}${e.end_time ? `–${e.end_time.slice(0, 5)}` : ""}`
    : `${e.date_label} (tentative)`;

export const allEvents = cache(async () => {
  const { data, error } = await (await db())
    .from("events")
    .select("*, event_categories(name,color), projects(name)")
    .order("start_date");
  if (error) throw new Error(error.message);
  return data as unknown as Ev[];
});

export const getEventById = cache(async (id: string) => {
  const { data, error } = await (await db())
    .from("events")
    .select("*, event_categories(name,color), projects(name)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as unknown as Ev | null;
});
