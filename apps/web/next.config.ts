import type { NextConfig } from "next";

// The FastAPI service (services/api): carbon accounting, clusters, microgrid dispatch.
// It is reached through /core/* so it never collides with this app's own route handlers under /api/*.
const API_ORIGIN = process.env.API_ORIGIN ?? "http://127.0.0.1:8811";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/core/:path*", destination: `${API_ORIGIN}/api/:path*` }];
  },
};

export default nextConfig;
