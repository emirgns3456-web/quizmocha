import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to `web/`; a stray package-lock.json in the repo's
  // parent folder otherwise makes Next guess a wider root and warn.
  turbopack: {
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
