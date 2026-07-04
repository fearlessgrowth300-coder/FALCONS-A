import { getUser } from "@/lib/auth";
import { getStore } from "@/lib/store";
import type { AuthUser, Project } from "@/lib/types";

// Shared authorization helper for API routes. Returns the user + project, or a
// Response to return early (401 / 404).
export async function authorizeProject(
  projectId: string
): Promise<{ user: AuthUser; project: Project } | { error: Response }> {
  const user = await getUser();
  if (!user) {
    return { error: Response.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (!projectId) {
    return { error: Response.json({ error: "projectId is required" }, { status: 400 }) };
  }
  const project = await getStore().getProject(projectId);
  if (!project || project.user_id !== user.id) {
    return { error: Response.json({ error: "Project not found" }, { status: 404 }) };
  }
  return { user, project };
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "site"
  );
}
