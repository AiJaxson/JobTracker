import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { Application, Profile } from "@/lib/supabase";

async function getAdminData() {
  const supabase = getSupabaseAdmin();
  const [appsRes, profilesRes] = await Promise.all([
    supabase.from("applications").select("id, user_id, company, job_title, industry, created_at").order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, email, full_name"),
  ]);
  if (appsRes.error) throw new Error(appsRes.error.message);
  if (profilesRes.error) throw new Error(profilesRes.error.message);
  const applications = (appsRes.data ?? []) as Application[];
  const profiles = (profilesRes.data ?? []) as Profile[];
  const profileById = new Map(profiles.map((p) => [p.id, p]));
  const uniqueIndustries = new Set(applications.map((a) => a.industry).filter(Boolean)) as Set<string>;
  const countByUserId = new Map<string, number>();
  for (const a of applications) {
    countByUserId.set(a.user_id, (countByUserId.get(a.user_id) ?? 0) + 1);
  }
  const usersWithCounts = profiles.map((p) => ({
    ...p,
    application_count: countByUserId.get(p.id) ?? 0,
  }));
  return {
    applications,
    profileById,
    totalApplications: applications.length,
    uniqueIndustriesCount: uniqueIndustries.size,
    usersWithCounts: usersWithCounts.sort((a, b) => b.application_count - a.application_count),
  };
}

export default async function AdminPage() {
  let data: Awaited<ReturnType<typeof getAdminData>>;
  try {
    data = await getAdminData();
  } catch (e) {
    return (
      <div className="min-h-screen p-8">
        <div className="rounded-lg border border-red-900/50 bg-red-950/20 p-4 text-red-300">
          Failed to load data. Ensure Supabase env vars are set and migrations are applied.
        </div>
        <Link href="/" className="mt-4 inline-block text-sm text-zinc-400 hover:text-zinc-200">
          ← Home
        </Link>
      </div>
    );
  }

  const { applications, profileById, totalApplications, uniqueIndustriesCount, usersWithCounts } = data;

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-100">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-zinc-400">Job applications from inbound email</p>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-zinc-600 bg-zinc-800/50 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
          >
            ← Home
          </Link>
        </div>

        {/* Summary cards */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/50 p-5">
            <p className="text-sm font-medium text-zinc-400">Total Applications</p>
            <p className="mt-1 text-3xl font-semibold text-zinc-100">{totalApplications}</p>
          </div>
          <div className="rounded-xl border border-zinc-700/50 bg-zinc-900/50 p-5">
            <p className="text-sm font-medium text-zinc-400">Unique Industries</p>
            <p className="mt-1 text-3xl font-semibold text-zinc-100">{uniqueIndustriesCount}</p>
          </div>
        </div>

        {/* Users and application counts */}
        <div className="mb-8">
          <h2 className="mb-3 text-lg font-medium text-zinc-200">Users & application counts</h2>
          <div className="overflow-hidden rounded-xl border border-zinc-700/50 bg-zinc-900/30">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-700/50 bg-zinc-800/30">
                  <th className="px-4 py-3 font-medium text-zinc-300">Email</th>
                  <th className="px-4 py-3 font-medium text-zinc-300">Name</th>
                  <th className="px-4 py-3 font-medium text-zinc-300">Applications</th>
                </tr>
              </thead>
              <tbody>
                {usersWithCounts.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-700/30 last:border-0">
                    <td className="px-4 py-3 text-zinc-200">{u.email}</td>
                    <td className="px-4 py-3 text-zinc-400">{u.full_name ?? "—"}</td>
                    <td className="px-4 py-3 font-medium text-zinc-100">{u.application_count}</td>
                  </tr>
                ))}
                {usersWithCounts.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-zinc-500">
                      No users yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* All applications table */}
        <div>
          <h2 className="mb-3 text-lg font-medium text-zinc-200">All applications</h2>
          <div className="overflow-hidden rounded-xl border border-zinc-700/50 bg-zinc-900/30">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-700/50 bg-zinc-800/30">
                    <th className="px-4 py-3 font-medium text-zinc-300">Date</th>
                    <th className="px-4 py-3 font-medium text-zinc-300">User</th>
                    <th className="px-4 py-3 font-medium text-zinc-300">Company</th>
                    <th className="px-4 py-3 font-medium text-zinc-300">Job title</th>
                    <th className="px-4 py-3 font-medium text-zinc-300">Industry</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => {
                    const profile = profileById.get(a.user_id);
                    return (
                      <tr key={a.id} className="border-b border-zinc-700/30 last:border-0">
                        <td className="whitespace-nowrap px-4 py-3 text-zinc-400">
                          {new Date(a.created_at).toLocaleDateString(undefined, {
                            dateStyle: "short",
                          })}
                        </td>
                        <td className="px-4 py-3 text-zinc-300">{profile?.email ?? a.user_id}</td>
                        <td className="px-4 py-3 text-zinc-200">{a.company ?? "—"}</td>
                        <td className="px-4 py-3 text-zinc-200">{a.job_title ?? "—"}</td>
                        <td className="px-4 py-3 text-zinc-400">{a.industry ?? "—"}</td>
                      </tr>
                    );
                  })}
                  {applications.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                        No applications yet. Forward job confirmation emails to your Postmark inbound address.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
