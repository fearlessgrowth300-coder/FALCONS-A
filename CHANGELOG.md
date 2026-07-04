# Falcons Builder — Changelog

## MVP (built in one pass) ✅

An AI website builder: sign up → describe a site → AI generates it → preview in-app →
edit by chat → publish to a live URL.

### Verified stop condition
- `npm install` ✅ (401 packages)
- `npm run lint` ✅ (no warnings/errors)
- `tsc --noEmit` typecheck ✅
- `npm run build` ✅ (11 routes, one harmless Edge-runtime warning from supabase-js in middleware)
- End-to-end HTTP flow ✅ — 18/18 checks (see `verify.mjs`): public routes load, auth
  guard (401), dashboard lists projects, generate → real HTML, project page renders,
  edit-by-chat recolors the site, spec endpoint, publish → live `/p/<slug>` serving the site.

### What was built
- **Next.js 14 (App Router) + TypeScript + Tailwind** scaffold.
- **AI provider abstraction** (`src/lib/ai`): `mock` (default, deterministic — no keys
  needed), `claude`, and `openai` providers behind one interface; `generateSpec` /
  `editSpec` with safe fallbacks. Switch via `AI_PROVIDER`.
- **Storage/auth abstraction** (`src/lib/store`, `src/lib/auth`): runs in **demo mode**
  (cookie session + file-backed store at `.data/db.json`) with **zero config**, and
  upgrades to **Supabase** (auth + Postgres) when env keys are present.
- **Generator** (`src/lib/generator/render.ts`): SiteSpec → self-contained HTML page
  (Tailwind CDN) — the sandboxed code-gen output and preview content.
- **Pages**: landing, login, signup, dashboard (lists + creates projects),
  project workspace (chat + live preview iframe + device toggle + publish),
  published site route `/p/[slug]`, 404.
- **API**: `/api/spec`, `/api/generate`, `/api/edit`, `/api/publish` (all auth-guarded).
- **Version history**: every generation/edit is stored as a `version` row (DB-based history).
- **Supabase schema**: `supabase_schema.sql` (projects, versions, messages + RLS).

## Update — customer-facing staged pipeline ✅
The generate/edit flow now streams calm, branded progress instead of running
silently, and never shows raw logs.
- **Streaming pipeline** (`src/lib/pipeline.ts`): `runGenerateStaged` /
  `runEditStaged` async generators emit friendly messages — *Understanding your
  business… → Planning your website… → Writing your content… → Designing your
  homepage… → Building your site… → Checking the preview… → (Fixing layout
  issues… when needed) → Your first version is ready.*
- **Honest check/fix** (`src/lib/generator/validate.ts`): validates the generated
  HTML and repairs it; the "Fixing layout issues…" step only appears when there's
  a real fix (mock output is clean; real-LLM output may need it).
- **NDJSON transport** (`src/lib/stream.ts`): `/api/generate` and `/api/edit` now
  stream events; on ANY internal failure the stream still closes with a working
  page — the customer never sees `Module not found` / `Type error` / `Hydration
  failed`. (Verified by `verify-stream.mjs` scanning the stream: 9/9 checks.)
- **Workspace** shows a live stage card (spinner → green check per step),
  auto-starts the first build on open, and degrades to a gentle "tap retry"
  message — no stack traces, ever.

## Not yet built (next steps / TODO)
- Real sandboxed multi-file project generation (MVP renders a single self-contained
  HTML doc rather than a full React/Vite project).
- Real CDN deploy on publish (current `/api/publish` is an in-app placeholder serving
  from `/p/<slug>`; wire Vercel/Netlify later).
- Version history UI (data is stored; no restore/diff UI yet).
- Streaming generation progress in the chat panel.
- Supabase Auth UI polish (email confirm, OAuth) — currently password sign-in/up only.
- Rate limiting / usage metering per user.

## Run
```
npm install
npm run dev      # or: npm run build && npm run start
# open http://localhost:3000  (demo mode — no keys needed)
```
To go live: copy `.env.local.example` → `.env.local`, set `AI_PROVIDER` + keys and/or
Supabase env, then run `supabase_schema.sql` in your Supabase project.
