import { buildCanonicalUrl, SITE_NAME } from "./site";

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: buildCanonicalUrl("/"),
    description:
      "Preparation platform for the Digital Master Test (dMAT) featuring programmatically generated Figure Sequences, Mathematical Equations, Latin Squares, and a 90-minute Core Module mock examination.",
    inLanguage: "en",
  };
}

export function buildWebApplicationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: buildCanonicalUrl("/"),
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    inLanguage: "en",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Browser-based dMAT preparation platform with untimed drills, configurable timed practice, and a 90-minute Core Module examination simulator.",
  };
}

export function buildBreadcrumbSchema(
  items: readonly { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

export function buildLearningResourceSchema(params: {
  name: string;
  description: string;
  path: string;
  learningResourceType: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: params.name,
    description: params.description,
    url: buildCanonicalUrl(params.path),
    learningResourceType: params.learningResourceType,
    educationalUse: "Practice",
    isAccessibleForFree: true,
    inLanguage: "en",
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: buildCanonicalUrl("/"),
    },
  };
}

export function buildFaqSchema(
  items: readonly { question: string; answer: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
