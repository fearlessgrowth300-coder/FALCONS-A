"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/types";

interface Props {
  projectId: string;
  initialHtml: string;
  initialMessages: ChatMessage[];
  initialPrompt: string;
  published: boolean;
  publishedSlug: string | null;
}

type ChatItem = { role: "user" | "assistant"; content: string };
type Stage = { label: string; done: boolean };

export default function Workspace({
  projectId,
  initialHtml,
  initialMessages,
  initialPrompt,
  published: initialPublished,
  publishedSlug: initialSlug,
}: Props) {
  const [html, setHtml] = useState(initialHtml);
  const [messages, setMessages] = useState<ChatItem[]>(
    initialMessages.map((m) => ({ role: m.role, content: m.content }))
  );
  const [stages, setStages] = useState<Stage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [canRetry, setCanRetry] = useState(false);
  const [publishUrl, setPublishUrl] = useState<string | null>(
    initialPublished && initialSlug ? `/p/${initialSlug}` : null
  );
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const startedRef = useRef(false);

  // Auto-start the first build so the customer sees the branded sequence.
  useEffect(() => {
    if (!startedRef.current && !initialHtml && initialMessages.length === 0) {
      startedRef.current = true;
      void runStream("/api/generate", { projectId, prompt: initialPrompt }, initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Consume an NDJSON progress stream. Only ever shows friendly messages.
  async function runStream(url: string, payload: object, userEcho?: string) {
    setBusy(true);
    setCanRetry(false);
    setStages([]);
    if (userEcho) setMessages((m) => [...m, { role: "user", content: userEcho }]);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.body) throw new Error("no stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line);
          if (ev.t === "stage") {
            setStages((prev) => [...prev.map((s) => ({ ...s, done: true })), { label: ev.label, done: false }]);
          } else if (ev.t === "done") {
            setStages((prev) => prev.map((s) => ({ ...s, done: true })));
            if (ev.html) setHtml(ev.html);
            setMessages((m) => [...m, { role: "assistant", content: ev.message || "Your website is ready." }]);
          }
        }
      }
      // Let the final check mark render briefly, then clear the activity card.
      setTimeout(() => setStages([]), 700);
    } catch {
      // Customer-safe: no logs, just a gentle message + retry.
      setStages([]);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "That took a moment longer than expected. Tap retry to continue." },
      ]);
      setCanRetry(true);
    }
    setBusy(false);
  }

  function retry() {
    void runStream("/api/generate", { projectId, prompt: initialPrompt });
  }

  async function sendEdit(e: React.FormEvent) {
    e.preventDefault();
    const instruction = input.trim();
    if (!instruction || busy) return;
    setInput("");
    await runStream("/api/edit", { projectId, instruction }, instruction);
  }

  async function publish() {
    setBusy(true);
    try {
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await res.json();
      if (data.url) setPublishUrl(data.url);
    } catch {
      // ignore — publish button stays available
    }
    setBusy(false);
  }

  return (
    <div className="flex-1 grid grid-cols-1 md:grid-cols-[380px_1fr] min-h-0">
      {/* Chat panel */}
      <div className="flex flex-col border-r border-[var(--line)] min-h-0">
        <div className="flex-1 overflow-auto p-4 space-y-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl px-3.5 py-2.5 text-sm ${
                m.role === "user"
                  ? "bg-brand/15 border border-brand/30"
                  : "bg-[var(--panel)] border border-[var(--line)]"
              }`}
            >
              {m.content}
            </div>
          ))}

          {/* Live staged progress — the calm, branded sequence */}
          {stages.length > 0 && (
            <div className="rounded-xl p-3.5 bg-[var(--panel)] border border-[var(--line)] space-y-2">
              {stages.map((s, i) => (
                <div key={i} className="flex items-center gap-2.5 text-sm">
                  {s.done ? (
                    <span className="w-4 h-4 rounded-full grid place-items-center bg-green-500/90 text-[10px] text-white">
                      ✓
                    </span>
                  ) : (
                    <span className="w-4 h-4 rounded-full border-2 border-brand border-t-transparent animate-spin" />
                  )}
                  <span className={s.done ? "opacity-60" : ""}>{s.label}</span>
                </div>
              ))}
            </div>
          )}

          {canRetry && (
            <button
              onClick={retry}
              className="px-4 py-2 rounded-lg bg-brand text-white font-semibold text-sm"
            >
              Retry
            </button>
          )}
        </div>

        <form onSubmit={sendEdit} className="p-3 border-t border-[var(--line)] flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={html ? "Ask for a change (e.g. make it blue, add a contact section)" : "Preparing your website…"}
            className="flex-1 rounded-lg px-3 py-2.5 bg-black/30 border border-[var(--line)] outline-none focus:border-brand text-sm"
            disabled={busy || !html}
          />
          <button
            disabled={busy || !html}
            className="rounded-lg px-4 py-2.5 bg-brand text-white font-semibold text-sm disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>

      {/* Preview panel */}
      <div className="flex flex-col min-h-0">
        <div className="h-11 flex items-center justify-between px-4 border-b border-[var(--line)] shrink-0">
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => setDevice("desktop")}
              className={`px-2.5 py-1 rounded ${device === "desktop" ? "bg-brand/20 text-brand" : "opacity-60"}`}
            >
              Desktop
            </button>
            <button
              onClick={() => setDevice("mobile")}
              className={`px-2.5 py-1 rounded ${device === "mobile" ? "bg-brand/20 text-brand" : "opacity-60"}`}
            >
              Mobile
            </button>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {publishUrl && (
              <a href={publishUrl} target="_blank" rel="noreferrer" className="text-green-400">
                {publishUrl}
              </a>
            )}
            <button
              onClick={publish}
              disabled={busy || !html}
              className="px-3 py-1.5 rounded-lg bg-green-500/90 text-white font-semibold disabled:opacity-50"
            >
              {publishUrl ? "Republish" : "Publish"}
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 bg-white/5 grid place-items-center p-3">
          {html ? (
            <iframe
              title="preview"
              srcDoc={html}
              className={`h-full bg-white rounded-lg border border-[var(--line)] ${
                device === "mobile" ? "w-[390px]" : "w-full"
              }`}
            />
          ) : (
            <div className="text-center opacity-70">
              <div className="w-8 h-8 mx-auto rounded-full border-2 border-brand border-t-transparent animate-spin" />
              <p className="mt-4 text-sm">Creating your website…</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
