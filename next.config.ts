import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output keeps the production Docker image small.
  output: "standalone",
  // Playwright e2e drives the dev server at 127.0.0.1; Next blocks cross-origin
  // dev resources from non-localhost origins, which left pages unhydrated.
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
