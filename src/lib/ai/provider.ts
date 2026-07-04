// AI provider abstraction. Every provider implements `complete`. The rest of the
// app never imports a concrete provider directly — it calls `getProvider()`.

export interface CompletionRequest {
  system: string;
  prompt: string;
  json?: boolean; // hint that we want a JSON object back
  maxTokens?: number;
}

export interface AIProvider {
  name: string;
  complete(req: CompletionRequest): Promise<string>;
}
