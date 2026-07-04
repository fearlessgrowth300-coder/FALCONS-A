import { NextRequest } from "next/server";
import { authorizeProject, slugify } from "@/lib/api";
import { getStore } from "@/lib/store";

// Step 11 — publish (placeholder for a real CDN deploy). Marks the project
// published and assigns a slug served at /p/<slug>.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const projectId = String(body.projectId || "");

  const auth = await authorizeProject(projectId);
  if ("error" in auth) return auth.error;

  const store = getStore();
  const latest = await store.latestVersion(projectId);
  if (!latest) {
    return Response.json({ error: "Nothing to publish yet" }, { status: 400 });
  }

  const slug =
    auth.project.published_slug ||
    `${slugify(auth.project.name)}-${projectId.slice(0, 6)}`;

  await store.updateProject(projectId, { published: true, published_slug: slug });

  return Response.json({ url: `/p/${slug}`, slug });
}
