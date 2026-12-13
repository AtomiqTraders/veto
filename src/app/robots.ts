import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/og/"],
      disallow: "/api/",
    },
    sitemap: "https://veto-solana.vercel.app/sitemap.xml",
  };
}
