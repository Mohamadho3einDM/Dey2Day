/**
 * Public base URL of the site, used for metadata, canonical links, the
 * sitemap and structured data. Set NEXT_PUBLIC_SITE_URL at build time.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://deytoday.ir"
).replace(/\/+$/, "");

import { LOCALES, localePath, type Locale } from "./i18n";

/** Absolute URL for a site path such as `/catalog` or `/products/cake`. */
export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * hreflang links for one page: every language URL plus x-default (Persian).
 * `path` is the unprefixed path, e.g. `/catalog` or `/products/cake`.
 */
export function alternateLanguages(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) {
    languages[locale] = absoluteUrl(localePath(locale, path));
  }
  languages["x-default"] = absoluteUrl(path);
  return languages;
}

/** Canonical URL and hreflang links for the current language. */
export function pageAlternates(locale: Locale, path: string) {
  return {
    canonical: localePath(locale, path),
    languages: alternateLanguages(path),
  };
}
