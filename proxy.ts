import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site-url";

/**
 * Security headers on every response.
 *
 * They live in middleware rather than next.config `headers()`, because on
 * the shared host Apache answers first-term requests and only some routes
 * reached the config headers. Middleware runs for documents and APIs alike,
 * so nothing the app serves goes out without them.
 *
 * Scripts are strict: only this origin, and inline scripts only with the
 * per-request nonce minted below ('strict-dynamic' then trusts scripts
 * those load). The nonce goes into the request headers too, so Next.js
 * stamps it on its own runtime and flight scripts while rendering; the
 * root layout reads it back to nonce the theme-init script. There is no
 * 'unsafe-inline' anywhere in script-src.
 */
function contentSecurityPolicy(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "media-src 'self' https:",
    "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Localized site routes: Persian at the root, English at /en, Arabic at /ar. */
function isSitePath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/catalog" ||
    pathname.startsWith("/catalog/") ||
    pathname === "/cookito" ||
    pathname.startsWith("/cookito/") ||
    pathname === "/privacy" ||
    pathname === "/about" ||
    pathname === "/faq" ||
    pathname === "/contact" ||
    pathname === "/products" ||
    pathname.startsWith("/products/") ||
    pathname === "/journal" ||
    pathname.startsWith("/journal/")
  );
}

/**
 * Reads a language prefix from the URL. `/en/catalog` becomes
 * `{ locale: "en", path: "/catalog" }`; an unprefixed path stays Persian.
 */
function readLocalePrefix(pathname: string): { locale: Locale | null; path: string } {
  for (const locale of ["en", "ar"] as const) {
    const prefix = `/${locale}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return { locale, path: pathname.slice(prefix.length) || "/" };
    }
  }
  return { locale: null, path: pathname };
}

function setSecurityHeaders(response: NextResponse, csp: string) {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()",
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains",
  );
}

/**
 * One site, one address. `dey2day.ir` is an alias of the same account and
 * serves the same app, so every URL on it goes to the canonical host with
 * a 301. That keeps search engines from indexing a second copy.
 */
const CANONICAL_HOST = new URL(SITE_URL).host.toLowerCase();
const ALIAS_HOSTS = new Set(["dey2day.ir", "www.dey2day.ir"]);

function requestHost(request: NextRequest): string {
  const raw = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  return raw.split(",")[0].trim().split(":")[0].toLowerCase();
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);
  const { pathname } = request.nextUrl;

  const host = requestHost(request);
  if (ALIAS_HOSTS.has(host) && host !== CANONICAL_HOST) {
    const target = new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(target, 301);
  }

  // `/fa/...` is not a real URL: Persian lives at the root.
  if (pathname === "/fa" || pathname.startsWith("/fa/")) {
    const rest = pathname.slice(3) || "/";
    if (isSitePath(rest)) {
      const url = request.nextUrl.clone();
      url.pathname = rest;
      return NextResponse.redirect(url, 308);
    }
  }

  let locale: Locale = DEFAULT_LOCALE;
  let rewriteTo: string | null = null;

  const prefixed = readLocalePrefix(pathname);
  if (prefixed.locale && isSitePath(prefixed.path)) {
    // Keep the browser URL (`/en/catalog`) and render the root route in
    // the requested language, told apart by the `x-locale` header.
    locale = prefixed.locale;
    rewriteTo = `${prefixed.path}${request.nextUrl.search}`;
  } else if (!prefixed.locale) {
    // Proxy runs again on the internal rewrite; keep the language set on
    // the first pass instead of falling back to Persian.
    const forwarded = request.headers.get("x-locale");
    if (isLocale(forwarded)) locale = forwarded;
  }

  // The request copy carries the CSP, nonce and language into rendering,
  // which is how Next.js learns the nonce and stamps its own scripts, and
  // how server components know which language to render.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-locale", locale);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = rewriteTo
    ? NextResponse.rewrite(new URL(rewriteTo, request.url), {
        request: { headers: requestHeaders },
      })
    : NextResponse.next({ request: { headers: requestHeaders } });
  setSecurityHeaders(response, csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * Run on everything except static assets and files that Next serves
     * straight from disk, which never see middleware anyway.
     */
    "/((?!_next/static|_next/image|favicon.ico|favicon.svg|brand/|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf)$).*)",
  ],
};
