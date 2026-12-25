import EventForm from "../form";
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string; project?: string }> }) {
  const { msg, project } = await searchParams;
  return <EventForm msg={msg} projectId={project} />;
}
