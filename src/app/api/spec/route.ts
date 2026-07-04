import { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { generateSpec } from "@/lib/ai";

// Step 7 — AI spec generation. prompt -> structured SiteSpec (no persistence).
export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });

  const { prompt } = await req.json().catch(() => ({ prompt: "" }));
  if (!prompt || typeof prompt !== "string") {
    return Response.json({ error: "prompt is required" }, { status: 400 });
  }

  const spec = await generateSpec(prompt);
  return Response.json({ spec });
}
