import type { MetadataRoute } from "next";
import { LOCALES, localePath } from "@/lib/i18n";
import { getCategories, listProducts } from "@/lib/products";
import { listJournalPosts } from "@/lib/journal";
import { absoluteUrl, alternateLanguages } from "@/lib/site-url";

// Reads products from the database on each request, so it is never built
// against a missing database.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await listProducts().catch(() => []);
  const categories = await getCategories().catch(() => []);

  const entry = (
    path: string,
    options: { changeFrequency: "daily" | "weekly" | "monthly" | "yearly"; priority: number; lastModified?: Date | string; images?: string[] },
  ): MetadataRoute.Sitemap =>
    LOCALES.map((locale) => ({
      url: absoluteUrl(localePath(locale, path)),
      lastModified: options.lastModified,
      changeFrequency: options.changeFrequency,
      priority: options.priority,
      alternates: { languages: alternateLanguages(path) },
      ...(options.images && options.images.length > 0 ? { images: options.images } : {}),
    }));

  const pages: MetadataRoute.Sitemap = [
    ...entry("/", { changeFrequency: "daily", priority: 1 }),
    ...entry("/catalog", { changeFrequency: "daily", priority: 0.9 }),
    ...categories.flatMap((category) =>
      entry(`/catalog/${category.category}`, {
        changeFrequency: "weekly",
        priority: 0.7,
      }),
    ),
    ...entry("/cookito", { changeFrequency: "monthly", priority: 0.6 }),
    ...entry("/privacy", { changeFrequency: "yearly", priority: 0.2 }),
    ...entry("/about", { changeFrequency: "monthly", priority: 0.5 }),
    ...entry("/faq", { changeFrequency: "monthly", priority: 0.5 }),
    ...entry("/contact", { changeFrequency: "monthly", priority: 0.6 }),
    ...entry("/journal", { changeFrequency: "weekly", priority: 0.7 }),
  ];

  const productUrls: MetadataRoute.Sitemap = products.flatMap((product) =>
    entry(`/products/${product.slug}`, {
      lastModified: product.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
      images: product.media
        .filter((item) => item.type === "image")
        .map((item) => item.url)
        .filter((url) => /^https?:\/\//.test(url)),
    }),
  );

  const journalPosts = await listJournalPosts().catch(() => []);
  const journalUrls: MetadataRoute.Sitemap = journalPosts.flatMap((post) => {
    const coverUrl = post.cover
      ? post.cover.startsWith("http")
        ? post.cover
        : absoluteUrl(post.cover)
      : "";
    return entry(`/journal/${post.slug}`, {
      lastModified: post.publishedAt,
      changeFrequency: "monthly",
      priority: 0.6,
      images: coverUrl ? [coverUrl] : [],
    });
  });

  return [...pages, ...productUrls, ...journalUrls];
}
