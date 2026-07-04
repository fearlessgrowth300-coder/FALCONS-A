import { NextRequest } from "next/server";
import { getStore } from "@/lib/store";

// Serves a published site's HTML at /p/<slug> — the "live URL" for MVP.
export async function GET(_req: NextRequest, { params }: { params: { slug: string } }) {
  const store = getStore();
  const project = await store.getProjectBySlug(params.slug);
  if (!project) {
    return new Response("Site not found or not published.", {
      status: 404,
      headers: { "content-type": "text/plain" },
    });
  }
  const latest = await store.latestVersion(project.id);
  if (!latest) {
    return new Response("This site has no content yet.", {
      status: 404,
      headers: { "content-type": "text/plain" },
    });
  }
  return new Response(latest.html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
