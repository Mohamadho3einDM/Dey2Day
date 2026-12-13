import { NextResponse, type NextRequest } from "next/server";

/**
 * Security headers on every response.
 *
 * They live in middleware rather than next.config `headers()`, because on
 * the shared host Apache answers first-term requests and only some routes
 * reached the config headers. Middleware runs for documents and APIs alike,
 * so nothing the app serves goes out without them.
 *
 * Script sources stay `unsafe-inline`: the root layout inlines one small
 * theme script. Everything else is tight — same-origin default, fonts only
 * from Google, frames only the two video embeds the product pages use.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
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

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", CSP);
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
