import type { MetadataRoute } from "next";
import { enabledCategories } from "@/config/categories";
import { site } from "@/config/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${site.url}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...enabledCategories.map((c) => ({ url: `${site.url}/products/${c.id}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 })),
    { url: `${site.url}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
