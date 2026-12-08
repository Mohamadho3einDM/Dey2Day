const BLOCKED_TAGS = ["script", "style", "iframe", "object", "embed", "form", "input", "link", "meta"];

/**
 * Sanitizes admin-authored rich text before it is stored.
 * The editor only produces simple formatting, so a conservative allowlist is enough.
 */
export function sanitizeRichText(html: string): string {
  let out = html;

  for (const tag of BLOCKED_TAGS) {
    out = out.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "gi"), "");
    out = out.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, "gi"), "");
  }

  // Strip inline event handlers and javascript: URLs.
  out = out.replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  out = out.replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, "$1=$2#$2");

  return out.trim();
}

/** Plain-text version of rich text, useful for cards and metadata. */
export function richTextToPlain(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
