import type { Project, Version, ChatMessage, SiteSpec } from "@/lib/types";

// Storage abstraction. Two implementations: a local file-backed store (demo) and
// a Supabase-backed store (when configured). The app only talks to this interface.
export interface Store {
  createProject(userId: string, name: string, prompt: string): Promise<Project>;
  getProject(id: string): Promise<Project | null>;
  listProjects(userId: string): Promise<Project[]>;
  updateProject(id: string, patch: Partial<Project>): Promise<Project | null>;

  addVersion(
    projectId: string,
    data: { html: string; spec: SiteSpec | null; message: string }
  ): Promise<Version>;
  listVersions(projectId: string): Promise<Version[]>;
  latestVersion(projectId: string): Promise<Version | null>;

  addMessage(projectId: string, role: "user" | "assistant", content: string): Promise<ChatMessage>;
  listMessages(projectId: string): Promise<ChatMessage[]>;

  getProjectBySlug(slug: string): Promise<Project | null>;
}
