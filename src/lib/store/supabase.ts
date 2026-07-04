import type { Store } from "./types";
import type { Project, Version, ChatMessage, SiteSpec } from "@/lib/types";
import { getAdminClient } from "@/lib/supabase/admin";

// Supabase-backed store. Active when Supabase env is configured. Table shapes
// match supabase_schema.sql (projects, versions, messages).

export class SupabaseStore implements Store {
  private db = getAdminClient();

  async createProject(userId: string, name: string, prompt: string): Promise<Project> {
    const { data, error } = await this.db
      .from("projects")
      .insert({ user_id: userId, name: name || "Untitled site", prompt })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Project;
  }

  async getProject(id: string): Promise<Project | null> {
    const { data } = await this.db.from("projects").select("*").eq("id", id).maybeSingle();
    return (data as Project) ?? null;
  }

  async listProjects(userId: string): Promise<Project[]> {
    const { data } = await this.db
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    return (data as Project[]) ?? [];
  }

  async updateProject(id: string, patch: Partial<Project>): Promise<Project | null> {
    const { data } = await this.db
      .from("projects")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .maybeSingle();
    return (data as Project) ?? null;
  }

  async addVersion(
    projectId: string,
    payload: { html: string; spec: SiteSpec | null; message: string }
  ): Promise<Version> {
    const { data, error } = await this.db
      .from("versions")
      .insert({ project_id: projectId, ...payload })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Version;
  }

  async listVersions(projectId: string): Promise<Version[]> {
    const { data } = await this.db
      .from("versions")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    return (data as Version[]) ?? [];
  }

  async latestVersion(projectId: string): Promise<Version | null> {
    const { data } = await this.db
      .from("versions")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as Version) ?? null;
  }

  async addMessage(
    projectId: string,
    role: "user" | "assistant",
    content: string
  ): Promise<ChatMessage> {
    const { data, error } = await this.db
      .from("messages")
      .insert({ project_id: projectId, role, content })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ChatMessage;
  }

  async listMessages(projectId: string): Promise<ChatMessage[]> {
    const { data } = await this.db
      .from("messages")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true });
    return (data as ChatMessage[]) ?? [];
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const { data } = await this.db
      .from("projects")
      .select("*")
      .eq("published_slug", slug)
      .eq("published", true)
      .maybeSingle();
    return (data as Project) ?? null;
  }
}
