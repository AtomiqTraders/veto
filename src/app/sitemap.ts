import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://veto-solana.vercel.app";
  const now = new Date();
  return [
    { url: base, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/app`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/launch`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/coins`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${base}/wallet`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];
}
