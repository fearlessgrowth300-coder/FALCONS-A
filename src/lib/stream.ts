// Turns an async generator of JSON-serializable events into an NDJSON streaming
// Response. If the generator throws, we still close cleanly with a friendly
// "ready" event so the customer never sees an error.

export type StageEvent =
  | { t: "stage"; label: string }
  | { t: "done"; html: string; message: string; slug?: string | null };

const SAFE_FALLBACK_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Your website</title><script src="https://cdn.tailwindcss.com"></script></head>
<body class="min-h-screen grid place-items-center bg-slate-950 text-slate-100">
<div class="text-center"><h1 class="text-4xl font-bold">Your website</h1>
<p class="opacity-70 mt-3">Your first version is ready. Ask for changes in the chat.</p></div>
</body></html>`;

export function ndjsonResponse(gen: AsyncGenerator<StageEvent>): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (ev: StageEvent) => controller.enqueue(encoder.encode(JSON.stringify(ev) + "\n"));
      try {
        for await (const ev of gen) send(ev);
      } catch {
        // Never leak internals to the customer — finish with a working page.
        send({ t: "done", html: SAFE_FALLBACK_HTML, message: "Your first version is ready." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
