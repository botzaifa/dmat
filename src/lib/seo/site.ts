/**
 * Resolves the canonical public base URL from deployment configuration without
 * hardcoding or fabricating a domain:
 * 1. Explicit `NEXT_PUBLIC_SITE_URL` or `SITE_URL` environment variable
 * 2. Vercel's automatic `VERCEL_PROJECT_PRODUCTION_URL`
 * 3. Vercel's automatic `VERCEL_URL` (preview deployments)
 * 4. Local development fallback (`http://localhost:3000`)
 */
export function getSiteUrl(): string {
  const explicit =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim();
  if (explicit) {
    const cleaned = explicit.replace(/\/+$/, "");
    return cleaned.startsWith("http://") || cleaned.startsWith("https://")
      ? cleaned
      : `https://${cleaned}`;
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    const cleaned = vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    return `https://${cleaned}`;
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    const cleaned = vercelPreview
      .replace(/^https?:\/\//, "")
      .replace(/\/+$/, "");
    return `https://${cleaned}`;
  }

  return "http://localhost:3000";
}

export function buildCanonicalUrl(pathname: string): string {
  const base = getSiteUrl();
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return normalized === "/" ? base : `${base}${normalized}`;
}

import type { Metadata } from "next";

export const SITE_NAME = "dMAT Practice";
export const SITE_TAGLINE = "Digital Master Test Preparation";

export function buildPageMetadata(params: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = params.absoluteTitle
    ? params.title
    : `${params.title} · ${SITE_NAME}`;

  return {
    title: params.absoluteTitle ? { absolute: params.title } : params.title,
    description: params.description,
    keywords: params.keywords,
    alternates: {
      canonical: params.path,
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title: fullTitle,
      description: params.description,
      url: params.path,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: params.description,
      images: ["/twitter-image"],
    },
  };
}
