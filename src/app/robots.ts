import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/uz", "/login"], disallow: ["/projects", "/account", "/admin", "/api/"] },
    sitemap: "https://postbrain-app.vercel.app/sitemap.xml",
  };
}
