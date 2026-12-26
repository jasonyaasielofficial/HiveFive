"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { setRole, setStatus } from "../extra-actions";

type Member = {
  id: string;
  full_name: string;
  email: string;
  batch: string | null;
  status: string;
};

type MemberRole = {
  user_id: string;
  role: string;
};

export default function MembersSearch({
  members,
  roles,
  initialQuery,
}: {
  members: Member[];
  roles: MemberRole[];
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const filteredMembers = useMemo(() => {
    const q = query.toLowerCase();
    return members.filter((member) =>
      `${member.full_name} ${member.email}`.toLowerCase().includes(q),
    );
  }, [members, query]);

  return (
    <section className="hf-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-lg font-bold">Members ({filteredMembers.length})</h2>
        <form className="relative w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            className="hf-input pl-9 text-sm"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or email"
            aria-label="Search members"
          />
        </form>
      </div>

      <ul className="divide-y divide-[var(--line)]">
        {filteredMembers.map((member) => {
          const role = roles.find((item) => item.user_id === member.id)?.role;
          return (
            <li key={member.id} className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <p className="font-semibold">{member.full_name || "Unnamed"}</p>
                <p className="truncate text-xs text-[var(--muted)] sm:text-sm">
                  {member.email} {member.batch && `· ${member.batch}`} ·{" "}
                  <span className={member.status === "active" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}>
                    {member.status}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={setRole.bind(null, member.id)} className="flex items-center gap-2">
                  <select name="role" key={role} defaultValue={role} className="hf-input w-auto py-1.5 text-xs sm:text-sm" aria-label="Role">
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super admin</option>
                  </select>
                  <button className="hf-btn-secondary py-1.5 text-xs">Set role</button>
                </form>
                <form action={setStatus.bind(null, member.id, member.status === "active" ? "suspended" : "active")}>
                  <button className={member.status === "active" ? "hf-btn-danger py-1.5 text-xs" : "hf-btn-secondary py-1.5 text-xs"}>
                    {member.status === "active" ? "Suspend" : "Reactivate"}
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
