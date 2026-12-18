/**
 * Rich-text cleaning for product descriptions.
 *
 * The old version removed a fixed list of bad tags and `on*` handlers with
 * regular expressions. That is easy to walk around (an unlisted tag, a
 * handler with odd spacing, a `java\tscript:` URL). This version works the
 * other way round: it tokenises the HTML, keeps only a short allowlist of
 * formatting tags, drops every attribute except a safe `href`/`src`, and
 * escapes anything it does not understand. Text content is entity-escaped
 * on the way out, so stored markup can never become live markup.
 */

const ALLOWED_TAGS = new Set([
  "p", "br", "strong", "b", "em", "i", "u", "s", "span",
  "ul", "ol", "li", "blockquote", "h3", "h4", "a", "img",
]);

/** Tags removed together with everything inside them. */
const DROP_WITH_CONTENT = new Set([
  "script", "style", "iframe", "object", "embed", "form", "input",
  "button", "textarea", "select", "link", "meta", "title", "base",
  "svg", "math", "video", "audio", "source", "canvas", "template",
]);

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(text: string): string {
  return escapeText(text).replace(/"/g, "&quot;");
}

/** A link target we are willing to emit; everything else becomes `#`. */
function safeUrl(raw: string): string {
  const value = raw.trim();
  // Strip control chars and spaces hiding inside the scheme (java\tscript:).
  const schemeProbe = value.replace(/[\u0000-\u0020\u007f]/g, "").toLowerCase();
  if (
    schemeProbe.startsWith("javascript:") ||
    schemeProbe.startsWith("vbscript:") ||
    schemeProbe.startsWith("data:")
  ) {
    return "#";
  }
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^(https?:\/\/)/i.test(value)) return value;
  if (/^mailto:/i.test(value) || /^tel:/i.test(value)) return value;
  return "#";
}

interface TagToken {
  name: string;
  attrs: Map<string, string>;
  closing: boolean;
  selfClosing: boolean;
}

/** Parses one `<...>` run; returns null when the text is not a real tag. */
function parseTag(raw: string): TagToken | null {
  let body = raw.trim();
  if (!body || body.startsWith("!") || body.startsWith("?")) return null;

  let closing = false;
  if (body.startsWith("/")) {
    closing = true;
    body = body.slice(1).trim();
  }
  const selfClosing = /\/$/.test(body);
  if (selfClosing) body = body.replace(/\/$/, "");

  const nameMatch = body.match(/^([A-Za-z][A-Za-z0-9-]*)/);
  if (!nameMatch) return null;
  const name = nameMatch[1].toLowerCase();

  const attrs = new Map<string, string>();
  const rest = body.slice(nameMatch[0].length);
  const attrRe = /([A-Za-z_:][-A-Za-z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rest)) !== null) {
    const key = m[1].toLowerCase();
    if (!attrs.has(key)) attrs.set(key, m[2] ?? m[3] ?? m[4] ?? "");
  }
  return { name, attrs, closing, selfClosing };
}

/**
 * Keeps simple formatting (paragraphs, bold, lists, links, images) and
 * removes everything else, including all attributes the editor never needs
 * (`style`, `class`, every `on*` handler).
 */
export function sanitizeRichText(html: string): string {
  let out = "";
  let i = 0;
  let dropTag: string | null = null;
  let dropDepth = 0;

  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      if (dropDepth === 0) out += escapeText(html.slice(i));
      break;
    }
    if (lt > i && dropDepth === 0) out += escapeText(html.slice(i, lt));

    // A `<` that does not start a tag name is plain text.
    const next = html[lt + 1];
    if (!next || !(/[A-Za-z/!]/.test(next))) {
      if (dropDepth === 0) out += "&lt;";
      i = lt + 1;
      continue;
    }

    // Comments and CDATA are dropped, not emitted.
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html.startsWith("<![CDATA[", lt)) {
      const end = html.indexOf("]]>", lt + 9);
      i = end === -1 ? html.length : end + 3;
      continue;
    }

    const gt = html.indexOf(">", lt + 1);
    if (gt === -1) {
      if (dropDepth === 0) out += escapeText(html.slice(lt));
      break;
    }
    const token = parseTag(html.slice(lt + 1, gt));
    i = gt + 1;
    if (!token) continue;

    if (dropDepth > 0) {
      if (token.name === dropTag) {
        if (token.closing) dropDepth = Math.max(0, dropDepth - 1);
        else if (!token.selfClosing) dropDepth += 1;
      }
      if (dropDepth === 0) dropTag = null;
      continue;
    }

    if (DROP_WITH_CONTENT.has(token.name)) {
      if (!token.closing && !token.selfClosing) {
        dropTag = token.name;
        dropDepth = 1;
      }
      continue;
    }
    if (!ALLOWED_TAGS.has(token.name)) continue; // unwrap: keep inner text

    if (token.name === "br") {
      if (!token.closing) out += "<br>";
      continue;
    }
    if (token.closing) {
      out += `</${token.name}>`;
      continue;
    }
    if (token.name === "a") {
      const href = safeUrl(token.attrs.get("href") ?? "");
      out += `<a href="${escapeAttr(href)}" rel="noopener noreferrer nofollow">`;
      continue;
    }
    if (token.name === "img") {
      const src = safeUrl(token.attrs.get("src") ?? "");
      const alt = token.attrs.get("alt") ?? "";
      out += `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}" loading="lazy" decoding="async">`;
      continue;
    }
    out += `<${token.name}>`;
  }
  return out.trim();
}

/** Plain-text version of rich text, useful for cards and metadata. */
export function richTextToPlain(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
