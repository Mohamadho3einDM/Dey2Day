import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  // The site runs as a plain Node server on a shared host, so the build
  // produces a small self-contained folder that is uploaded as it is.
    output: "standalone",
  // fontkit reads its Unicode script trie from a file at import time,
  // through a URL webpack builds for it. In the server bundle that URL
  // is not a file path and readFileSync fails. Keep fontkit external
  // so Node loads it from node_modules, where the data file is.
  serverExternalPackages: ["fontkit"],
};

export default nextConfig;
