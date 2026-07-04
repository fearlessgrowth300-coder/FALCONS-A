import type { AIProvider } from "./provider";
import { mockProvider } from "./mock";
import { claudeProvider } from "./claude";
import { openaiProvider } from "./openai";
import { buildSpecFromText, applyEdit } from "./heuristics";
import type { SiteSpec } from "@/lib/types";

export type { AIProvider, CompletionRequest } from "./provider";

// Select the active provider from env. Defaults to the always-available mock.
export function getProvider(): AIProvider {
  const name = (process.env.AI_PROVIDER || "mock").toLowerCase();
  switch (name) {
    case "claude":
    case "anthropic":
      return claudeProvider;
    case "openai":
      return openaiProvider;
    default:
      return mockProvider;
  }
}

const SPEC_SYSTEM = `You are a web design planner. Given a plain-English description of a
website, produce a JSON "SiteSpec" describing it. Shape:
{ "name": string, "tagline": string, "description": string,
  "theme": { "primary": "#hex", "background": "#hex", "text": "#hex" },
  "sections": [ { "type": "hero|features|about|cta|footer|gallery|contact",
                  "heading": string, "body": string, "items"?: string[] } ] }
Always include at least hero, features, about, cta and footer sections.`;

const EDIT_SYSTEM = `You edit an existing website SiteSpec. You receive JSON
{ "current": <SiteSpec>, "instruction": <string> }. Apply the instruction and
return the FULL updated SiteSpec as JSON with the same shape.`;

function coerceSpec(raw: string, fallbackText: string, current?: SiteSpec): SiteSpec {
  try {
    const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    const obj = JSON.parse(cleaned);
    if (obj && obj.name && Array.isArray(obj.sections)) {
      return obj as SiteSpec;
    }
  } catch {
    // fall through to deterministic fallback
  }
  return current ? applyEdit(current, fallbackText) : buildSpecFromText(fallbackText);
}

export async function generateSpec(prompt: string): Promise<SiteSpec> {
  const provider = getProvider();
  try {
    const raw = await provider.complete({ system: SPEC_SYSTEM, prompt, json: true });
    return coerceSpec(raw, prompt);
  } catch {
    // Never fail the flow — fall back to deterministic generation.
    return buildSpecFromText(prompt);
  }
}

export async function editSpec(current: SiteSpec, instruction: string): Promise<SiteSpec> {
  const provider = getProvider();
  try {
    const raw = await provider.complete({
      system: EDIT_SYSTEM,
      prompt: JSON.stringify({ current, instruction }),
      json: true,
    });
    return coerceSpec(raw, instruction, current);
  } catch {
    return applyEdit(current, instruction);
  }
}
