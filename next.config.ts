import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    // A project opens on its home dashboard.
    return [{ source: "/projects/:projectId", destination: "/projects/:projectId/home", permanent: false }];
  },
  partialPrefetching: true,
  experimental: {
    // Revisiting a page within 30s reuses what the browser already has (instant back-and-forth).
    // Saving anything still refreshes it: server actions call revalidatePath, which clears this cache.
    staleTimes: { dynamic: 30 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
