import type { AIProvider, CompletionRequest } from "./provider";

// Anthropic (Claude) provider via the Messages API. Uses fetch — no SDK needed.
export const claudeProvider: AIProvider = {
  name: "claude",
  async complete(req: CompletionRequest): Promise<string> {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("ANTHROPIC_API_KEY is not set");
    const model = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

    const system = req.json
      ? `${req.system}\n\nRespond with ONLY a single valid JSON object. No prose, no code fences.`
      : req.system;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: req.maxTokens ?? 4000,
        system,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });

    if (!res.ok) {
      throw new Error(`Claude ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    const data = await res.json();
    const block = Array.isArray(data.content) ? data.content.find((b: { type: string }) => b.type === "text") : null;
    return block?.text ?? "";
  },
};
