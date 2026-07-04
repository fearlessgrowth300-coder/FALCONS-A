import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import Workspace from "@/components/Workspace";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: { id: string } }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const store = getStore();
  const project = await store.getProject(params.id);
  if (!project || project.user_id !== user.id) notFound();

  const [latest, messages] = await Promise.all([
    store.latestVersion(project.id),
    store.listMessages(project.id),
  ]);

  return (
    <main className="h-screen flex flex-col">
      <nav className="flex items-center justify-between px-5 h-14 border-b border-[var(--line)] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/dashboard" className="opacity-70 hover:opacity-100 text-sm">
            ← Dashboard
          </Link>
          <span className="font-semibold truncate">{project.name}</span>
        </div>
      </nav>
      <Workspace
        projectId={project.id}
        initialHtml={latest?.html ?? ""}
        initialMessages={messages}
        initialPrompt={project.prompt}
        published={project.published}
        publishedSlug={project.published_slug}
      />
    </main>
  );
}
