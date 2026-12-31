import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { db, getUser } from "@/lib/supabase";
import Nav from "./nav";
import PageTransition from "./page-transition";
import Toast from "./toast";

export default async function Shell({ children }: { children: React.ReactNode }) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [{ data: me }, { data: role }, { count }] = await Promise.all([
    supabase.from("profiles").select("full_name,status,avatar_url").eq("id", uid).single(),
    supabase.from("user_roles").select("role").eq("user_id", uid).single(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);

  const userName = me?.full_name || "Unnamed member";
  const userRole = role?.role?.replace("_", " ") || "member";

  return (
    <div className="min-h-screen overflow-x-clip md:flex">
      <Nav
        unread={count ?? 0}
        admin={role?.role === "admin" || role?.role === "super_admin"}
        userName={userName}
        userRole={userRole}
        avatarUrl={me?.avatar_url ?? null}
        logoutAction={logout}
      />
      <main className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col px-4 py-5 sm:px-6 md:px-8 md:py-7 lg:px-10">
        <div className="flex-1">
          {me?.status === "active" ? (
            <PageTransition>{children}</PageTransition>
          ) : (
            <div className="hf-card max-w-lg p-6">
              <h1 className="font-display text-xl font-bold">Account unavailable</h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Your account is suspended or its profile couldn’t be loaded. Contact an administrator.
              </p>
            </div>
          )}
        </div>
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">
          <span>
            © {new Date().getFullYear()} HiveFive · Everything happening. Everyone connected.
          </span>
          <Link href="/about" className="font-medium hover:text-[var(--fg)] hover:underline">
            About &amp; Core Team
          </Link>
        </footer>
      </main>
      <Suspense fallback={null}>
        <Toast />
      </Suspense>
    </div>
  );
}
