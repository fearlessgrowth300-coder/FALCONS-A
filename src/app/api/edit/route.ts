import { NextRequest } from "next/server";
import { authorizeProject } from "@/lib/api";
import { runEditStaged } from "@/lib/pipeline";
import { ndjsonResponse } from "@/lib/stream";

// Step 10 — edit by chat. Streams calm progress and ends with the updated preview.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const projectId = String(body.projectId || "");
  const instruction = String(body.instruction || "").trim();

  const auth = await authorizeProject(projectId);
  if ("error" in auth) return auth.error;

  if (!instruction) {
    return Response.json({ error: "instruction is required" }, { status: 400 });
  }

  return ndjsonResponse(runEditStaged(projectId, instruction));
}
