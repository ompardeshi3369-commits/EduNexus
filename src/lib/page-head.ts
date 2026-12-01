/** Route-specific metadata for campus portal content pages. */
export function pageHead(title: string, description: string) {
  const pageTitle = `${title} — EduNexus Portal`;
  return {
    meta: [
      { title: pageTitle },
      { name: "description", content: description },
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}