import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  // The site runs as a plain Node server on a shared host, so the build
  // produces a small self-contained folder that is uploaded as it is.
  output: "standalone",
};

export default nextConfig;
