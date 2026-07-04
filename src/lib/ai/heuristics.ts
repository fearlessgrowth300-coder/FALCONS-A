// Deterministic spec building — powers the mock provider and acts as a safety
// fallback when a real provider returns unparseable output. Pure functions, no I/O.

import type { SiteSpec, SpecSection } from "@/lib/types";

const PALETTES: Record<string, { primary: string; background: string; text: string }> = {
  purple: { primary: "#7c5cff", background: "#0d0b1a", text: "#ece9ff" },
  blue: { primary: "#3b82f6", background: "#0b1220", text: "#e6efff" },
  green: { primary: "#22c55e", background: "#07130d", text: "#e7ffee" },
  red: { primary: "#ef4444", background: "#1a0b0b", text: "#ffe9e9" },
  orange: { primary: "#f97316", background: "#1a0f07", text: "#fff0e6" },
  pink: { primary: "#ec4899", background: "#1a0b14", text: "#ffe9f5" },
  teal: { primary: "#14b8a6", background: "#07130f", text: "#e6fffb" },
  dark: { primary: "#7c5cff", background: "#08080c", text: "#e6e6f0" },
  light: { primary: "#7c5cff", background: "#f7f7fb", text: "#16161d" },
};

function pickPalette(text: string) {
  const t = text.toLowerCase();
  for (const key of Object.keys(PALETTES)) {
    if (t.includes(key)) return PALETTES[key];
  }
  return PALETTES.purple;
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

// Guess a product/site name from the prompt.
function deriveName(text: string): string {
  const forMatch = text.match(/(?:for|called|named)\s+(?:a\s+|an\s+|my\s+)?([a-z0-9'&\- ]{2,40})/i);
  if (forMatch) return titleCase(forMatch[1].trim().split(/[.,]/)[0]).slice(0, 40);
  const words = text.trim().split(/\s+/).slice(0, 3).join(" ");
  return titleCase(words || "My Website");
}

export function buildSpecFromText(text: string): SiteSpec {
  const clean = (text || "").trim() || "A modern website.";
  const name = deriveName(clean);
  const theme = pickPalette(clean);
  const t = clean.toLowerCase();

  const sections: SpecSection[] = [
    {
      type: "hero",
      heading: name,
      body: clean.length > 120 ? clean.slice(0, 120) + "…" : clean,
    },
    {
      type: "features",
      heading: "What you get",
      body: "Everything you need, thoughtfully designed.",
      items: ["Fast and responsive", "Clean, modern design", "Ready to publish"],
    },
    {
      type: "about",
      heading: "About",
      body: `${name} was built from a simple idea: ${clean}`,
    },
  ];

  if (/(gallery|portfolio|photo|image|showcase)/.test(t)) {
    sections.push({
      type: "gallery",
      heading: "Gallery",
      body: "A look at our work.",
      items: ["Project one", "Project two", "Project three"],
    });
  }
  if (/(contact|email|reach|get in touch|book|appointment)/.test(t)) {
    sections.push({
      type: "contact",
      heading: "Get in touch",
      body: "We'd love to hear from you.",
    });
  }

  sections.push({
    type: "cta",
    heading: "Ready to start?",
    body: `Join ${name} today.`,
  });
  sections.push({
    type: "footer",
    heading: name,
    body: `© ${new Date().getFullYear()} ${name}. All rights reserved.`,
  });

  return {
    name,
    tagline: sections[0].body,
    description: clean,
    theme,
    sections,
  };
}

// Apply a natural-language edit instruction to an existing spec (best-effort).
export function applyEdit(current: SiteSpec, instruction: string): SiteSpec {
  const next: SiteSpec = JSON.parse(JSON.stringify(current));
  const t = (instruction || "").toLowerCase();

  // Color changes
  for (const key of Object.keys(PALETTES)) {
    if (t.includes(key)) {
      next.theme = PALETTES[key];
      break;
    }
  }

  // Add sections on request
  if (/(add|include).*(contact)/.test(t) && !next.sections.some((s) => s.type === "contact")) {
    next.sections.splice(next.sections.length - 2, 0, {
      type: "contact",
      heading: "Get in touch",
      body: "We'd love to hear from you.",
    });
  }
  if (/(add|include).*(gallery|portfolio)/.test(t) && !next.sections.some((s) => s.type === "gallery")) {
    next.sections.splice(next.sections.length - 2, 0, {
      type: "gallery",
      heading: "Gallery",
      body: "A look at our work.",
      items: ["Project one", "Project two", "Project three"],
    });
  }

  // Rename / retitle
  const rename = instruction.match(/(?:rename|call|title).*?(?:to|it)\s+["']?([a-z0-9'&\- ]{2,40})["']?/i);
  if (rename) {
    const name = titleCase(rename[1].trim());
    next.name = name;
    const hero = next.sections.find((s) => s.type === "hero");
    if (hero) hero.heading = name;
  }

  // Headline change
  const headline = instruction.match(/(?:headline|hero|heading).*?(?:to|say|says)\s+["']?([^"'\n]{3,80})["']?/i);
  if (headline) {
    const hero = next.sections.find((s) => s.type === "hero");
    if (hero) hero.heading = headline[1].trim();
  }

  // Fallback: fold the instruction into the hero body so something visibly changes.
  if (
    !rename &&
    !headline &&
    !/(color|colour|dark|light|contact|gallery|portfolio)/.test(t) &&
    instruction.trim()
  ) {
    const hero = next.sections.find((s) => s.type === "hero");
    if (hero) hero.body = instruction.trim();
    next.tagline = instruction.trim();
  }

  return next;
}
