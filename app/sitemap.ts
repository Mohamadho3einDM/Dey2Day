import type { MetadataRoute } from "next";
import { listProducts } from "@/lib/products";
import { absoluteUrl } from "@/lib/site-url";

// Reads products from the database on each request, so it is never built
// against a missing database.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await listProducts().catch(() => []);

  const pages: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/catalog"),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/cookito"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/privacy"),
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];

  const productUrls: MetadataRoute.Sitemap = products.map((product) => ({
    url: absoluteUrl(`/products/${product.slug}`),
    lastModified: product.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
    images: product.media
      .filter((item) => item.type === "image")
      .map((item) => item.url)
      .filter((url) => /^https?:\/\//.test(url)),
  }));

  return [...pages, ...productUrls];
}
