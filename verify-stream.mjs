import { createHash, randomUUID } from "crypto";
import fs from "fs";
import path from "path";

const BASE = "http://127.0.0.1:3006";
const email = "stream@demo.com";
const uid = "demo_" + createHash("sha256").update(email).digest("hex").slice(0, 24);
const cookie = "fb_user=" + encodeURIComponent(JSON.stringify({ id: uid, email }));

let pass = 0, fail = 0;
const check = (n, c, e = "") => (c ? (pass++, console.log(`  ✓ ${n}`)) : (fail++, console.log(`  ✗ ${n} ${e}`)));

async function waitReady() {
  for (let i = 0; i < 40; i++) { try { const r = await fetch(BASE + "/"); if (r.ok) return; } catch {} await new Promise(r => setTimeout(r, 500)); }
  throw new Error("server not ready");
}

// Read an NDJSON stream, returning { labels, doneEvent, rawLines }.
async function readStream(url, payload) {
  const res = await fetch(BASE + url, {
    method: "POST", headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(payload),
  });
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", labels = [], done = null, rawLines = [];
  for (;;) {
    const { done: d, value } = await reader.read();
    if (d) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
      if (!line) continue;
      rawLines.push(line);
      const ev = JSON.parse(line);
      if (ev.t === "stage") labels.push(ev.label);
      else if (ev.t === "done") done = ev;
    }
  }
  return { labels, done, rawLines };
}

async function main() {
  await waitReady();

  // seed project
  const projectId = randomUUID();
  const dataDir = path.join(process.cwd(), ".data");
  fs.mkdirSync(dataDir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dataDir, "db.json"), JSON.stringify({
    projects: [{ id: projectId, user_id: uid, name: "Untitled site",
      prompt: "A premium website for my skincare brand", spec: null,
      published: false, published_slug: null, created_at: now, updated_at: now }],
    versions: [], messages: [],
  }));

  console.log("\n[A] Generate stream — friendly stages");
  const gen = await readStream("/api/generate", { projectId });
  console.log("    stages:", gen.labels.join("  →  "));
  check("streams multiple stage messages", gen.labels.length >= 4);
  check("shows 'Understanding your business…'", gen.labels.some(l => l.startsWith("Understanding")));
  check("shows 'Designing your homepage…'", gen.labels.includes("Designing your homepage…"));
  check("shows 'Checking the preview…'", gen.labels.includes("Checking the preview…"));
  check("ends with done + real HTML", gen.done && gen.done.html.includes("<!doctype html>"));
  check("final message is customer-friendly", gen.done && /ready/i.test(gen.done.message));

  console.log("\n[B] Edit stream");
  const edit = await readStream("/api/edit", { projectId, instruction: "make it blue" });
  console.log("    stages:", edit.labels.join("  →  "));
  check("edit streams stages", edit.labels.length >= 3);
  check("edit applied blue (#3b82f6)", edit.done && edit.done.html.includes("#3b82f6"));

  console.log("\n[C] No messy logs ever reach the customer");
  const allText = [...gen.rawLines, ...edit.rawLines].join("\n");
  const forbidden = ["Module not found", "Type error", "Hydration failed", "SyntaxError", "at Object.", "stack", "ENOENT", "TypeError"];
  const leaked = forbidden.filter(w => allText.includes(w));
  check("no raw error/log strings in stream", leaked.length === 0, leaked.join(","));

  console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
  process.exit(fail === 0 ? 0 : 1);
}
main().catch(e => { console.error("ERR", e); process.exit(1); });
