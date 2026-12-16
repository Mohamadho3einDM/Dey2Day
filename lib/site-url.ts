/**
 * Public base URL of the site, used for metadata, canonical links, the
 * sitemap and structured data. Set NEXT_PUBLIC_SITE_URL at build time.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://deytoday.ir"
).replace(/\/+$/, "");

/** Absolute URL for a site path such as `/catalog` or `/products/cake`. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
