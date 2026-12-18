import type { MetadataRoute } from "next";
import { PLATFORM_MODULES } from "@/lib/platform/modules";
import { buildCanonicalUrl } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: buildCanonicalUrl("/"),
      lastModified,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: buildCanonicalUrl("/exam"),
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: buildCanonicalUrl("/dmat-guide"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: buildCanonicalUrl("/feedback"),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: buildCanonicalUrl("/privacy"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: buildCanonicalUrl("/terms"),
      lastModified,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  // Dynamically include every publicly available practice module
  const moduleRoutes: MetadataRoute.Sitemap = PLATFORM_MODULES.filter(
    (mod): mod is typeof mod & { href: string } =>
      mod.status === "available" && typeof mod.href === "string" && mod.href.length > 0
  ).map((mod) => ({
    url: buildCanonicalUrl(mod.href),
    lastModified,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticRoutes, ...moduleRoutes];
}
