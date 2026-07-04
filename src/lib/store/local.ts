import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Store } from "./types";
import type { Project, Version, ChatMessage, SiteSpec } from "@/lib/types";

// File-backed store for demo mode. Persists to .data/db.json under the project
// root so the full flow survives a server restart. Server-side only.

interface DB {
  projects: Project[];
  versions: Version[];
  messages: ChatMessage[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function load(): DB {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const db = JSON.parse(raw);
    return { projects: db.projects || [], versions: db.versions || [], messages: db.messages || [] };
  } catch {
    return { projects: [], versions: [], messages: [] };
  }
}

function save(db: DB): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // In read-only environments persistence is best-effort; ignore.
  }
}

function now(): string {
  return new Date().toISOString();
}

export class LocalStore implements Store {
  async createProject(userId: string, name: string, prompt: string): Promise<Project> {
    const db = load();
    const project: Project = {
      id: randomUUID(),
      user_id: userId,
      name: name || "Untitled site",
      prompt,
      spec: null,
      published: false,
      published_slug: null,
      created_at: now(),
      updated_at: now(),
    };
    db.projects.push(project);
    save(db);
    return project;
  }

  async getProject(id: string): Promise<Project | null> {
    return load().projects.find((p) => p.id === id) ?? null;
  }

  async listProjects(userId: string): Promise<Project[]> {
    return load()
      .projects.filter((p) => p.user_id === userId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  async updateProject(id: string, patch: Partial<Project>): Promise<Project | null> {
    const db = load();
    const p = db.projects.find((x) => x.id === id);
    if (!p) return null;
    Object.assign(p, patch, { updated_at: now() });
    save(db);
    return p;
  }

  async addVersion(
    projectId: string,
    data: { html: string; spec: SiteSpec | null; message: string }
  ): Promise<Version> {
    const db = load();
    const version: Version = {
      id: randomUUID(),
      project_id: projectId,
      html: data.html,
      spec: data.spec,
      message: data.message,
      created_at: now(),
    };
    db.versions.push(version);
    save(db);
    return version;
  }

  async listVersions(projectId: string): Promise<Version[]> {
    return load()
      .versions.filter((v) => v.project_id === projectId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async latestVersion(projectId: string): Promise<Version | null> {
    const versions = await this.listVersions(projectId);
    return versions[0] ?? null;
  }

  async addMessage(
    projectId: string,
    role: "user" | "assistant",
    content: string
  ): Promise<ChatMessage> {
    const db = load();
    const msg: ChatMessage = {
      id: randomUUID(),
      project_id: projectId,
      role,
      content,
      created_at: now(),
    };
    db.messages.push(msg);
    save(db);
    return msg;
  }

  async listMessages(projectId: string): Promise<ChatMessage[]> {
    return load()
      .messages.filter((m) => m.project_id === projectId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }

  async getProjectBySlug(slug: string): Promise<Project | null> {
    return load().projects.find((p) => p.published && p.published_slug === slug) ?? null;
  }
}
