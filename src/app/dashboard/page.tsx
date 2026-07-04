import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { signOut } from "@/app/auth-actions";
import { createProject } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const user = await getUser();
  if (!user) redirect("/login");

  const projects = await getStore().listProjects(user.id);

  return (
    <main className="min-h-screen">
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <Link href="/" className="font-bold text-lg">
          Falcons<span className="text-brand">Builder</span>
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="opacity-60">{user.email}</span>
          <form action={signOut}>
            <button className="px-3 py-2 rounded-lg border border-[var(--line)]">Sign out</button>
          </form>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="rounded-2xl p-6 border border-[var(--line)] bg-[var(--panel)]">
          <h1 className="text-xl font-bold">Create a new website</h1>
          <p className="opacity-60 text-sm mt-1">Describe what you want and we&apos;ll generate it.</p>
          {searchParams.error && (
            <p className="mt-3 text-sm text-red-400">{searchParams.error}</p>
          )}
          <form action={createProject} className="mt-4 flex flex-col sm:flex-row gap-3">
            <input
              name="prompt"
              required
              placeholder="A landing page for my coffee brand, warm colors, with a gallery"
              className="flex-1 rounded-lg px-4 py-3 bg-black/30 border border-[var(--line)] outline-none focus:border-brand"
            />
            <button className="rounded-lg px-6 py-3 bg-brand text-white font-semibold whitespace-nowrap">
              Generate
            </button>
          </form>
        </div>

        <h2 className="mt-10 mb-4 font-semibold opacity-80">Your projects</h2>
        {projects.length === 0 ? (
          <div className="rounded-2xl p-10 border border-dashed border-[var(--line)] text-center opacity-60">
            No projects yet. Describe your first website above.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/project/${p.id}`}
                className="rounded-2xl p-5 border border-[var(--line)] bg-[var(--panel)] hover:border-brand transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold truncate">{p.name}</h3>
                  {p.published && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-400">
                      live
                    </span>
                  )}
                </div>
                <p className="opacity-60 text-sm mt-2 line-clamp-2">{p.prompt}</p>
                <p className="opacity-40 text-xs mt-3">
                  {new Date(p.updated_at).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
