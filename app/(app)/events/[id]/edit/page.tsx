import { notFound } from "next/navigation";
import { allEvents } from "@/lib/events";
import EventForm from "../../form";
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params;
  const event = (await allEvents()).find((e) => e.id === id);
  if (!event) notFound();
  return <EventForm event={event} msg={(await searchParams).msg} />;
}
