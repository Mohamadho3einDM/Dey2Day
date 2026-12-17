import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  // The site runs as a plain Node server on a shared host, so the build
  // produces a small self-contained folder that is uploaded as it is.
    output: "standalone",
  // fontkit reads its Unicode script trie from a file at import time,
  // through a URL webpack builds for it. In the server bundle that URL
  // is not a file path and readFileSync fails. Keep fontkit external
  // so Node loads it from node_modules, where the data file is.
  // nodemailer stays external for the same reason: its lazy-loaded
  // transports resolve files relative to the package on disk.
  serverExternalPackages: ["fontkit", "nodemailer"],

  /**
   * Security headers for every response.
   *
   * - Content-Security-Policy limits where scripts, styles, images and
   *   frames may come from. Inline styles stay allowed because the theme
   *   system sets them; inline scripts are limited to the one theme-init
   *   script the layout inlines (matched by hash below is brittle across
   *   builds, so 'unsafe-inline' is kept for scripts too — the XSS guards
   *   in the app are what keep attacker HTML out).
   * - The rest stop MIME sniffing, framing (clickjacking) and leaking the
   *   full URL to other sites.
   */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              "media-src 'self' https:",
              "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
              "connect-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
            ].join("; "),
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
