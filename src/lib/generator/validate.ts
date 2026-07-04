// Lightweight, honest checker + fixer for generated HTML. Powers the customer-
// facing "Checking the preview…" / "Fixing layout issues…" steps. Returns the
// (possibly repaired) HTML plus a list of human-friendly fixes that were applied.

export interface CheckResult {
  html: string;
  issues: string[]; // friendly descriptions of what was fixed
}

export function validateAndFix(input: string): CheckResult {
  let html = input || "";
  const issues: string[] = [];

  if (!/<!doctype html>/i.test(html)) {
    html = "<!doctype html>\n" + html;
    issues.push("Adding the page structure");
  }

  if (!/<html[\s>]/i.test(html)) {
    html = html.replace(/(<!doctype html>\s*)/i, `$1<html lang="en">`) + "\n</html>";
    issues.push("Wrapping up the page");
  }

  if (!/<meta\s+name=["']viewport["']/i.test(html)) {
    const tag = `<meta name="viewport" content="width=device-width, initial-scale=1" />`;
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${tag}`);
    else html = html.replace(/(<html[^>]*>)/i, `$1\n<head>\n  ${tag}\n</head>`);
    issues.push("Making it mobile-friendly");
  }

  if (!/<title>/i.test(html)) {
    const tag = `<title>Website</title>`;
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => `${m}\n  ${tag}`);
    issues.push("Adding a page title");
  }

  if (/<body[\s>]/i.test(html) && !/<\/body>/i.test(html)) {
    html += "\n</body>";
    issues.push("Tidying up the layout");
  }
  if (/<html[\s>]/i.test(html) && !/<\/html>/i.test(html)) {
    html += "\n</html>";
    issues.push("Finishing the markup");
  }

  return { html, issues };
}
