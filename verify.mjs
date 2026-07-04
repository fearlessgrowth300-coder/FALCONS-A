import { createHash, randomUUID } from "crypto";
import fs from "fs";
import path from "path";

const BASE = "http://127.0.0.1:3005";
const email = "test@demo.com";
const uid = "demo_" + createHash("sha256").update(email).digest("hex").slice(0, 24);
const cookie = "fb_user=" + encodeURIComponent(JSON.stringify({ id: uid, email }));

let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name} ${extra}`); }
}

async function waitReady() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(BASE + "/"); if (r.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server never became ready");
}

async function main() {
  await waitReady();

  console.log("\n[1] Public routes load");
  for (const p of ["/", "/login", "/signup"]) {
    const r = await fetch(BASE + p);
    check(`GET ${p} -> ${r.status}`, r.status === 200);
  }

  console.log("\n[2] Auth guard");
  const noAuth = await fetch(BASE + "/api/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ projectId: "x", prompt: "y" }),
  });
  check(`POST /api/generate without cookie -> 401`, noAuth.status === 401);

  // Seed a project owned by our demo user (simulates the create-project action).
  const projectId = randomUUID();
  const dataDir = path.join(process.cwd(), ".data");
  fs.mkdirSync(dataDir, { recursive: true });
  const nowISO = new Date().toISOString();
  fs.writeFileSync(path.join(dataDir, "db.json"), JSON.stringify({
    projects: [{
      id: projectId, user_id: uid, name: "Untitled site",
      prompt: "A landing page for a coffee brand with warm colors and a gallery",
      spec: null, published: false, published_slug: null,
      created_at: nowISO, updated_at: nowISO,
    }],
    versions: [], messages: [],
  }, null, 2));

  console.log("\n[3] Dashboard shows the project");
  const dash = await fetch(BASE + "/dashboard", { headers: { cookie } });
  const dashHtml = await dash.text();
  check("GET /dashboard -> 200", dash.status === 200);
  check("dashboard lists the seeded project", dashHtml.includes("coffee brand"));

  console.log("\n[4] Generate (prompt -> site)");
  const gen = await fetch(BASE + "/api/generate", {
    method: "POST", headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ projectId }),
  });
  const genData = await gen.json();
  check("POST /api/generate -> 200", gen.status === 200);
  check("returned real HTML doc", typeof genData.html === "string" && genData.html.includes("<!doctype html>"));
  check("HTML has generated content", genData.html && genData.html.toLowerCase().includes("coffee"));

  console.log("\n[5] Project page renders with preview");
  const proj = await fetch(BASE + "/project/" + projectId, { headers: { cookie } });
  check("GET /project/[id] -> 200", proj.status === 200);

  console.log("\n[6] Edit by chat changes the site");
  const edit = await fetch(BASE + "/api/edit", {
    method: "POST", headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ projectId, instruction: "make it blue" }),
  });
  const editData = await edit.json();
  check("POST /api/edit -> 200", edit.status === 200);
  check("edit applied blue theme (#3b82f6)", editData.html && editData.html.includes("#3b82f6"));

  console.log("\n[7] Spec endpoint");
  const spec = await fetch(BASE + "/api/spec", {
    method: "POST", headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ prompt: "a portfolio site, dark theme" }),
  });
  const specData = await spec.json();
  check("POST /api/spec -> 200", spec.status === 200);
  check("spec has name + sections", specData.spec && specData.spec.name && Array.isArray(specData.spec.sections));

  console.log("\n[8] Publish -> live URL");
  const pub = await fetch(BASE + "/api/publish", {
    method: "POST", headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ projectId }),
  });
  const pubData = await pub.json();
  check("POST /api/publish -> 200", pub.status === 200);
  check("returned /p/<slug> url", typeof pubData.url === "string" && pubData.url.startsWith("/p/"));

  const live = await fetch(BASE + pubData.url);
  const liveHtml = await live.text();
  check(`GET ${pubData.url} (live site) -> 200`, live.status === 200);
  check("live site serves the blue HTML", liveHtml.includes("#3b82f6"));

  console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => { console.error("VERIFY ERROR:", e); process.exit(1); });
