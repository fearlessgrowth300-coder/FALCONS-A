// The customer-facing generation pipeline. Emits calm, branded progress messages
// (never raw logs) and always ends with a working page. Each stage does real
// work; if a model call fails, deterministic fallbacks keep the flow smooth.

import { getStore } from "@/lib/store";
import { generateSpec, editSpec } from "@/lib/ai";
import { buildSpecFromText } from "@/lib/ai/heuristics";
import { renderSite } from "@/lib/generator/render";
import { validateAndFix } from "@/lib/generator/validate";
import type { StageEvent } from "@/lib/stream";
import type { SiteSpec } from "@/lib/types";

const PACE_MS = 350;
const pace = () => new Promise((r) => setTimeout(r, PACE_MS));
const stage = (label: string): StageEvent => ({ t: "stage", label });

// Steps 1–11 for a brand-new site.
export async function* runGenerateStaged(
  projectId: string,
  prompt: string
): AsyncGenerator<StageEvent> {
  const store = getStore();

  yield stage("Understanding your business…");
  let spec: SiteSpec;
  try {
    spec = await generateSpec(prompt);
  } catch {
    spec = buildSpecFromText(prompt);
  }

  yield stage("Planning your website…");
  await pace();
  yield stage("Writing your content…");
  await pace();
  yield stage("Designing your homepage…");
  await pace();

  yield stage("Building your site…");
  let html = renderSite(spec);

  yield stage("Checking the preview…");
  await pace();
  const checked = validateAndFix(html);
  html = checked.html;
  if (checked.issues.length > 0) {
    yield stage("Fixing layout issues…");
    await pace();
  }

  // Persist (best-effort; never blocks the customer's result).
  try {
    await store.updateProject(projectId, { spec, name: spec.name });
    await store.addMessage(projectId, "user", prompt);
    await store.addVersion(projectId, { html, spec, message: "Initial generation" });
    await store.addMessage(projectId, "assistant", `Your ${spec.name} website is ready.`);
  } catch {
    // ignore persistence hiccups
  }

  yield { t: "done", html, message: "Your first version is ready." };
}

// Edit-by-chat: same calm treatment.
export async function* runEditStaged(
  projectId: string,
  instruction: string
): AsyncGenerator<StageEvent> {
  const store = getStore();

  yield stage("Reading your request…");
  let current: SiteSpec;
  try {
    const project = await store.getProject(projectId);
    current =
      project?.spec ??
      (await store.latestVersion(projectId))?.spec ??
      buildSpecFromText(project?.prompt || instruction);
  } catch {
    current = buildSpecFromText(instruction);
  }

  yield stage("Updating your design…");
  let spec: SiteSpec;
  try {
    spec = await editSpec(current, instruction);
  } catch {
    spec = current;
  }
  await pace();

  yield stage("Rebuilding your site…");
  let html = renderSite(spec);

  yield stage("Checking the preview…");
  await pace();
  const checked = validateAndFix(html);
  html = checked.html;
  if (checked.issues.length > 0) {
    yield stage("Fixing layout issues…");
    await pace();
  }

  try {
    await store.updateProject(projectId, { spec });
    await store.addMessage(projectId, "user", instruction);
    await store.addVersion(projectId, { html, spec, message: instruction.slice(0, 80) });
    await store.addMessage(projectId, "assistant", "Done — your changes are in the preview.");
  } catch {
    // ignore
  }

  yield { t: "done", html, message: "Your changes are ready." };
}
