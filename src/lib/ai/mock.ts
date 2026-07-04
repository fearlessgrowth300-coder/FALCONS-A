import type { AIProvider, CompletionRequest } from "./provider";
import { buildSpecFromText, applyEdit } from "./heuristics";
import type { SiteSpec } from "@/lib/types";

// Deterministic, zero-dependency provider. Lets the whole MVP flow work with no
// API keys. It inspects the request shape to decide whether it's a fresh spec
// request or an edit request.
export const mockProvider: AIProvider = {
  name: "mock",
  async complete(req: CompletionRequest): Promise<string> {
    if (req.json) {
      // Edit request? prompt is JSON: { current, instruction }
      try {
        const parsed = JSON.parse(req.prompt);
        if (parsed && parsed.current && typeof parsed.instruction === "string") {
          const edited = applyEdit(parsed.current as SiteSpec, parsed.instruction);
          return JSON.stringify(edited);
        }
      } catch {
        // not JSON — treat as a fresh prompt
      }
      return JSON.stringify(buildSpecFromText(req.prompt));
    }
    // Plain-text completion (rarely used in MVP).
    return `Here is a response for: ${req.prompt.slice(0, 200)}`;
  },
};
