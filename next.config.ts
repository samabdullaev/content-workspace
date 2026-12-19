import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    // A brand opens on its Calendar (Plan). Old URLs keep working (docs/design/navigation.md).
    return [
      { source: "/projects/:projectId", destination: "/projects/:projectId/plan", permanent: false },
      { source: "/projects/:projectId/home", destination: "/projects/:projectId/plan", permanent: false },
      {
        source: "/projects/:projectId/brain",
        has: [{ type: "query", key: "tab", value: "market" }],
        destination: "/projects/:projectId/market",
        permanent: false,
      },
      { source: "/projects/:projectId/settings", destination: "/projects/:projectId/settings/general", permanent: false },
      { source: "/account", destination: "/account/profile", permanent: false },
    ];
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
