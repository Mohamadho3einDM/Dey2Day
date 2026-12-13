export type VideoEmbed =
  | { kind: "iframe"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link"; src: string };

/**
 * Turns a video URL into something the gallery can render.
 * Only known providers are embedded; anything else falls back to an outbound link.
 */
export function getVideoEmbed(rawUrl: string): VideoEmbed {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    // Relative uploads are fine; anything else is not a video we render.
    if (rawUrl.startsWith("/") && !rawUrl.startsWith("//")) {
      return /.(mp4|webm|ogg|mov)$/i.test(rawUrl) ? { kind: "file", src: rawUrl } : { kind: "link", src: rawUrl };
    }
    return { kind: "link", src: "#" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { kind: "link", src: "#" };
  }

  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    if (id && /^[A-Za-z0-9_-]+$/.test(id)) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }

  if (host.endsWith("youtube.com")) {
    const id = url.searchParams.get("v");
    if (id && /^[A-Za-z0-9_-]+$/.test(id)) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    const embedMatch = url.pathname.match(/\/embed\/([\w-]+)/);
    if (embedMatch) {
      return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}` };
    }
  }

  if (host === "vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    if (id && /^\d+$/.test(id)) return { kind: "iframe", src: `https://player.vimeo.com/video/${id}` };
  }

  if (host === "player.vimeo.com") {
    return { kind: "iframe", src: rawUrl };
  }

  if (/\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) {
    return { kind: "file", src: rawUrl };
  }

  return { kind: "link", src: rawUrl };
}
