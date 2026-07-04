// Shared domain types used across the app.

export interface SiteSpec {
  name: string;
  tagline: string;
  description: string;
  theme: {
    primary: string; // hex
    background: string; // hex
    text: string; // hex
  };
  sections: SpecSection[];
}

export interface SpecSection {
  type: "hero" | "features" | "about" | "cta" | "footer" | "gallery" | "contact";
  heading: string;
  body: string;
  items?: string[]; // e.g. feature bullet points
}

export interface ChatMessage {
  id: string;
  project_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface Version {
  id: string;
  project_id: string;
  html: string;
  spec: SiteSpec | null;
  message: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  prompt: string;
  spec: SiteSpec | null;
  published: boolean;
  published_slug: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
}
