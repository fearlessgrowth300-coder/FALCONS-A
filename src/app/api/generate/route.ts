import { NextRequest } from "next/server";
import { authorizeProject } from "@/lib/api";
import { runGenerateStaged } from "@/lib/pipeline";
import { ndjsonResponse } from "@/lib/stream";

// Step 5–9 — code generation, build, check, fix. Streams calm progress messages
// (NDJSON) and ends with the finished preview HTML.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const projectId = String(body.projectId || "");
  const prompt = String(body.prompt || "");

  const auth = await authorizeProject(projectId);
  if ("error" in auth) return auth.error;

  const promptToUse = prompt || auth.project.prompt;
  if (!promptToUse) {
    return Response.json({ error: "No prompt to generate from" }, { status: 400 });
  }

  return ndjsonResponse(runGenerateStaged(projectId, promptToUse));
}
