import type { MetadataRoute } from "next";

const base = "https://postbrain-app.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: `${base}/`, uz: `${base}/uz` };
  return [
    { url: `${base}/`, alternates: { languages } },
    { url: `${base}/uz`, alternates: { languages } },
  ];
}
