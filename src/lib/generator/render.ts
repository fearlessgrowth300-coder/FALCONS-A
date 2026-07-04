import type { SiteSpec, SpecSection } from "@/lib/types";

// Renders a SiteSpec into a complete, self-contained HTML document. Tailwind is
// pulled from the Play CDN so the output needs no build step — perfect for MVP
// preview + publish. This is the "sandboxed code generation" output.

function esc(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function section(s: SpecSection, spec: SiteSpec): string {
  const primary = spec.theme.primary;
  switch (s.type) {
    case "hero":
      return `
      <header class="px-6 py-24 text-center max-w-4xl mx-auto">
        <div class="inline-block mb-4 px-3 py-1 rounded-full text-xs font-medium"
             style="background:${primary}22;color:${primary}">${esc(spec.tagline)}</div>
        <h1 class="text-5xl sm:text-6xl font-extrabold tracking-tight">${esc(s.heading)}</h1>
        <p class="mt-6 text-lg opacity-80 max-w-2xl mx-auto">${esc(s.body)}</p>
        <a href="#cta" class="inline-block mt-8 px-7 py-3 rounded-xl font-semibold"
           style="background:${primary};color:#fff">Get started</a>
      </header>`;
    case "features": {
      const cards = (s.items || []).map(
        (item) => `
        <div class="rounded-2xl p-6 border" style="border-color:${primary}33">
          <div class="w-10 h-10 rounded-lg mb-4" style="background:${primary}"></div>
          <h3 class="font-semibold text-lg">${esc(item)}</h3>
          <p class="opacity-70 mt-2 text-sm">Built in to every ${esc(spec.name)} site.</p>
        </div>`
      ).join("");
      return `
      <section class="px-6 py-20 max-w-5xl mx-auto">
        <h2 class="text-3xl font-bold text-center">${esc(s.heading)}</h2>
        <p class="text-center opacity-70 mt-3">${esc(s.body)}</p>
        <div class="grid sm:grid-cols-3 gap-5 mt-12">${cards}</div>
      </section>`;
    }
    case "gallery": {
      const tiles = (s.items || []).map(
        (item) => `
        <div class="aspect-video rounded-2xl grid place-items-center font-semibold"
             style="background:${primary}22;color:${primary}">${esc(item)}</div>`
      ).join("");
      return `
      <section class="px-6 py-20 max-w-5xl mx-auto">
        <h2 class="text-3xl font-bold text-center">${esc(s.heading)}</h2>
        <p class="text-center opacity-70 mt-3">${esc(s.body)}</p>
        <div class="grid sm:grid-cols-3 gap-5 mt-12">${tiles}</div>
      </section>`;
    }
    case "about":
      return `
      <section class="px-6 py-20 max-w-3xl mx-auto text-center">
        <h2 class="text-3xl font-bold">${esc(s.heading)}</h2>
        <p class="opacity-80 mt-5 leading-relaxed">${esc(s.body)}</p>
      </section>`;
    case "contact":
      return `
      <section class="px-6 py-20 max-w-lg mx-auto text-center">
        <h2 class="text-3xl font-bold">${esc(s.heading)}</h2>
        <p class="opacity-70 mt-3">${esc(s.body)}</p>
        <form class="mt-8 space-y-3" onsubmit="event.preventDefault();this.querySelector('p').classList.remove('hidden')">
          <input class="w-full rounded-xl px-4 py-3 bg-black/20 border" style="border-color:${primary}44" placeholder="Your email" />
          <textarea class="w-full rounded-xl px-4 py-3 bg-black/20 border" style="border-color:${primary}44" placeholder="Message"></textarea>
          <button class="w-full rounded-xl py-3 font-semibold" style="background:${primary};color:#fff">Send</button>
          <p class="hidden text-sm opacity-70">Thanks! This is a demo form.</p>
        </form>
      </section>`;
    case "cta":
      return `
      <section id="cta" class="px-6 py-20 text-center">
        <div class="max-w-2xl mx-auto rounded-3xl p-12" style="background:${primary}18">
          <h2 class="text-3xl font-bold">${esc(s.heading)}</h2>
          <p class="opacity-80 mt-3">${esc(s.body)}</p>
          <a href="#" class="inline-block mt-6 px-7 py-3 rounded-xl font-semibold"
             style="background:${primary};color:#fff">Start now</a>
        </div>
      </section>`;
    case "footer":
      return `
      <footer class="px-6 py-10 text-center opacity-60 text-sm border-t" style="border-color:${primary}22">
        ${esc(s.body)}
      </footer>`;
    default:
      return "";
  }
}

export function renderSite(spec: SiteSpec): string {
  const body = spec.sections.map((s) => section(s, spec)).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(spec.name)}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { background:${spec.theme.background}; color:${spec.theme.text};
           font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  </style>
</head>
<body>
${body}
</body>
</html>`;
}
