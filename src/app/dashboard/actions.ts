"use server";

import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getStore } from "@/lib/store";

// Create a project from the dashboard, then open its workspace. The first build
// runs (and streams its progress) inside the workspace so the customer sees the
// branded "Creating your website…" sequence.
export async function createProject(formData: FormData): Promise<void> {
  const user = await getUser();
  if (!user) redirect("/login");

  const prompt = String(formData.get("prompt") || "").trim();
  if (!prompt) redirect("/dashboard?error=Describe%20your%20website%20first");

  const store = getStore();
  const project = await store.createProject(user.id, "Untitled site", prompt);

  redirect(`/project/${project.id}`);
}
