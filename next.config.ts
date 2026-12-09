import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

// Makes the D1/R2 bindings from wrangler.jsonc available to `next dev`.
initOpenNextCloudflareForDev({ configPath: "./wrangler.jsonc" });

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
