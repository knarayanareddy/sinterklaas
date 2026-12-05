import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // gzip in `next start` can buffer Server-Sent Events; the race stream must flush immediately.
  // Put compression in your reverse proxy instead (and disable proxy buffering for /api/race/*/events).
  compress: false,
  allowedDevOrigins: ["*.e2b.app"],
};

export default nextConfig;
