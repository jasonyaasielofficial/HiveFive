import EventForm from "../form";
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  return <EventForm msg={(await searchParams).msg} />;
}
