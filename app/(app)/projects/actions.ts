"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

const done = (path: string, error: { message: string } | null) => {
  if (error) redirect(`${path}?msg=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect(`${path}?msg=Saved.`);
};

export async function membership(pid: string, act: "join" | "accept" | "approve" | "remove" | "invite" | "add", user: string | null, form: FormData) {
  const supabase = await db();
  const me = (await supabase.auth.getUser()).data.user!.id;
  const uid = user ?? (act === "invite" || act === "add" ? String(form.get("user") ?? "") : me);
  const t = supabase.from("project_members");
  let res;
  if (act === "join") {
    const { data } = await supabase.from("projects").select("join_policy").eq("id", pid).single();
    res = await t.insert({ project_id: pid, user_id: uid, status: data?.join_policy === "open" ? "active" : "pending" });
  } else if (act === "invite") res = await t.insert({ project_id: pid, user_id: uid, status: "invited" });
  else if (act === "add") {
    if (!uid) done(`/projects/${pid}`, { message: "Choose a member." });
    const existing = await t.select("status").eq("project_id", pid).eq("user_id", uid).maybeSingle();
    if (existing.error) done(`/projects/${pid}`, existing.error);
    if (existing.data?.status !== "active") {
      res = existing.data
        ? await t.update({ status: "active" }).eq("project_id", pid).eq("user_id", uid)
        : await t.insert({ project_id: pid, user_id: uid, status: "active" });
    }
  }
  else if (act === "remove") res = await t.delete().eq("project_id", pid).eq("user_id", uid);
  else res = await t.update({ status: "active" }).eq("project_id", pid).eq("user_id", uid);
  done(`/projects/${pid}`, res?.error ?? null);
}

export async function saveProject(id: string | null, form: FormData) {
  const get = (k: string) => String(form.get(k) ?? "").trim() || null;
  const row = { name: get("name"), description: get("description"), coordinator_id: get("coordinator_id"),
    join_policy: get("join_policy"), category: get("category"), start_date: get("start_date"), end_date: get("end_date") };
  const t = (await db()).from("projects");
  const res = id ? await t.update(row).eq("id", id).select("id") : await t.insert(row).select("id");
  done(id ? `/projects/${id}` : "/projects", res.error ?? (res.data?.length ? null : { message: "Not authorised." }));
}

export async function deleteProject(id: string) {
  const supabase = await db();
  const { data: admin } = await supabase.rpc("is_admin");
  if (!admin) done(`/projects/${id}`, { message: "Not authorised." });

  const evRes = await supabase.from("events").delete().eq("project_id", id);
  if (evRes.error) done(`/projects/${id}`, evRes.error);

  const projRes = await supabase.from("projects").delete().eq("id", id).select("id");
  if (projRes.error) done(`/projects/${id}`, projRes.error);
  if (!projRes.data?.length) done(`/projects/${id}`, { message: "Not authorised." });

  revalidatePath("/", "layout");
  redirect("/projects?msg=Project%20and%20all%20its%20events%20deleted.");
}

export async function deleteProjectEvent(projectId: string, eventId: string) {
  const supabase = await db();
  const { data: admin } = await supabase.rpc("is_admin");
  if (!admin) done(`/projects/${projectId}`, { message: "Not authorised." });

  const res = await supabase.from("events").delete().eq("id", eventId).eq("project_id", projectId).select("id");
  done(`/projects/${projectId}`, res.error ?? (res.data?.length ? null : { message: "Could not delete event." }));
}
