import { listJournalPosts } from "@/lib/journal";
import { SITE_URL, absoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const posts = await listJournalPosts().catch(() => []);

  const items = posts
    .map((post) => {
      const link = absoluteUrl(`/journal/${post.slug}`);
      const cover = post.cover
        ? post.cover.startsWith("http")
          ? post.cover
          : absoluteUrl(post.cover)
        : "";
      return `    <item>
      <title>${escapeXml(post.title.fa)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(post.publishedAt || Date.now()).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt.fa)}</description>${
        cover
          ? `\n      <enclosure url="${escapeXml(cover)}" type="image/jpeg" />`
          : ""
      }
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>ژورنال دی تو دی</title>
    <link>${SITE_URL}</link>
    <description>${escapeXml("یادداشت‌ها و داستان‌های آشپزخانهٔ قنادی دی.")}</description>
    <language>fa-IR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}