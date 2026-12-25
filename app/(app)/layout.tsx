import { logout } from "@/app/actions";
import { db } from "@/lib/supabase";
import Link from "next/link";
import Nav from "./nav";

export default async function Shell({ children }: { children: React.ReactNode }) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [{ data: me }, { data: role }, { count }] = await Promise.all([
    supabase.from("profiles").select("full_name,status").eq("id", uid).single(),
    supabase.from("user_roles").select("role").eq("user_id", uid).single(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  return (
    <div className="min-h-screen md:flex">
      <aside className="sidebar flex flex-wrap items-center justify-between gap-3 p-3 md:sticky md:top-0 md:h-screen md:w-60 md:flex-col md:flex-nowrap md:items-stretch md:justify-start md:overflow-y-auto">
        <Link href="/" aria-label="HiveFive home" className="font-display flex items-center gap-2 px-2 text-xl font-bold hover:opacity-80">
          <span className="hex h-6 w-7 bg-amber-400" />HiveFive
        </Link>
        <Nav unread={count ?? 0} admin={role?.role === "admin" || role?.role === "super_admin"} />
        <div className="w-full px-2 text-sm md:mt-auto">
          <p className="truncate font-semibold">{me?.full_name || "Unnamed member"}</p>
          <p className="opacity-60">{role?.role.replace("_", " ")}</p>
          <form action={logout}><button className="mt-1 underline">Log out</button></form>
        </div>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 md:p-10">{me?.status === "active" ? children : <p>Your account is suspended or its profile couldn’t be loaded. Contact an administrator.</p>}</main>
    </div>
  );
}
