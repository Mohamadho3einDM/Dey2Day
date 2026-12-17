import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGallery } from "@/components/product-gallery";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, JsonLd } from "@/components/structured-data";
import { formatDate, formatNumber } from "@/lib/format";
import { localePath, t } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import { localizedProductText } from "@/lib/i18n/catalog-data";
import { SEED_PRODUCTS } from "@/lib/seed-data";
import { getLocale } from "@/lib/locale";
import { getProductBySlug, listProducts } from "@/lib/products";
import { richTextToPlain } from "@/lib/sanitize";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const product = await getProductBySlug(slug);
  if (!product) return { title: t(locale, "product.notFound") };

  const seed = SEED_PRODUCTS.find((item) => item.slug === product.slug);
  const text = localizedProductText(product, seed, locale);
  const path = `/products/${product.slug}`;
  const description = richTextToPlain(text.description).slice(0, 160);
  const cover = product.media.find((item) => item.type === "image")?.url;
  const image = cover ? (cover.startsWith("/") ? absoluteUrl(cover) : cover) : undefined;

  return {
    title: text.title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      title: `${text.title} | Dey2day`,
      description,
      url: absoluteUrl(localePath(locale, path)),
      type: "article",
      siteName: "Dey2day",
      locale: locale === "fa" ? "fa_IR" : locale === "ar" ? "ar_EG" : "en_US",
      images: [{ url: image ?? absoluteUrl("/brand/dey-logo.webp"), alt: text.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${text.title} | Dey2day`,
      description,
      images: [image ?? absoluteUrl("/brand/dey-logo.webp")],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const locale = await getLocale();
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const seed = SEED_PRODUCTS.find((item) => item.slug === product.slug);
  const text = localizedProductText(product, seed, locale);

  const ingredients = text.ingredients
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

  const historyParagraphs = text.bakingHistory
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  const path = `/products/${product.slug}`;
  const plainDescription = richTextToPlain(text.description).slice(0, 500);
  const images = product.media
    .filter((item) => item.type === "image")
    .map((item) => (item.url.startsWith("/") ? absoluteUrl(item.url) : item.url));
  const categoryName = categoryLabel(product.category, locale);

  const relatedProducts = (await listProducts({ category: product.category, status: "active" }))
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  const availability = product.isArchived
    ? "https://schema.org/Discontinued"
    : product.salePrice > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: text.title,
    description: plainDescription,
    url: absoluteUrl(localePath(locale, path)),
    ...(images.length > 0 ? { image: images } : {}),
    category: categoryName,
    ...(product.sku ? { sku: product.sku, productID: product.sku } : {}),
    brand: { "@type": "Brand", name: "Dey2day" },
    ...(product.bakingDate ? { releaseDate: product.bakingDate } : {}),
    ...(product.salePrice > 0
      ? {
          offers: {
            "@type": "Offer",
            url: absoluteUrl(localePath(locale, path)),
            price: product.salePrice * 10,
            priceCurrency: "IRR",
            availability,
            itemCondition: "https://schema.org/NewCondition",
          },
        }
      : {}),
  };

  const breadcrumbJson = breadcrumbJsonLd([
    { name: t(locale, "breadcrumb.home"), path: localePath(locale, "/") },
    { name: t(locale, "breadcrumb.archive"), path: localePath(locale, "/catalog") },
    { name: categoryName, path: localePath(locale, `/catalog?category=${encodeURIComponent(product.category)}`) },
    { name: text.title, path: localePath(locale, path) },
  ]);

  return (
    <article className="relative">
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJson} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-gradient-to-b from-lilac-soft/60 via-cream to-transparent" />

      <div className="wrap relative pt-8">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <Link href={localePath(locale, "/catalog")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.archive")}
          </Link>
          <span className="text-plum/30">/</span>
          <Link
            href={localePath(locale, `/catalog?category=${encodeURIComponent(product.category)}`)}
            className="transition hover:text-plum"
          >
            {categoryLabel(product.category, locale)}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{text.title}</span>
        </nav>
      </div>

      <div className="wrap relative mt-8">
        <div className="grid items-start gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-14">
          <Reveal>
            <ProductGallery items={product.media} title={text.title} locale={locale} />
          </Reveal>

          <Reveal delay={100}>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={localePath(locale, `/catalog?category=${encodeURIComponent(product.category)}`)}
                className="rounded-full border border-plum/15 bg-white/70 px-3.5 py-1.5 text-[0.72rem] font-medium text-plum-deep transition hover:border-plum/40"
              >
                {categoryLabel(product.category, locale)}
              </Link>

              {product.isFeatured && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/70 px-3.5 py-1.5 text-[0.72rem] font-medium text-plum-deep">
                  <span className="h-1.5 w-1.5 rounded-full bg-goose" />
                  {t(locale, "product.featured")}
                </span>
              )}

              {product.isArchived && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-plum-night px-3.5 py-1.5 text-[0.72rem] font-medium text-blush">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="4" rx="1" />
                    <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
                    <path d="M10 14h4" />
                  </svg>
                  {t(locale, "product.archivedBadge")}
                </span>
              )}
            </div>

            <h1 className="mt-5 text-[2.15rem] leading-[1.35] text-plum-deep md:text-[2.9rem]">
              {text.title}
            </h1>

            <div className="mt-2 flex items-center gap-3">
              <span className="font-display text-sm italic text-plum/50">Dey Atelier</span>
              <span className="h-px w-8 bg-plum/20" />
              <span className="text-[0.72rem] text-ink-soft">
                {t(locale, "product.loggedIn", {
                  date: formatDate(product.createdAt.slice(0, 10), locale),
                })}
              </span>
            </div>

            {product.isArchived && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-plum/15 bg-lilac-soft/70 p-4">
                <span className="mt-0.5 text-plum" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <rect x="3" y="5" width="18" height="4" rx="1" />
                    <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
                    <path d="M10 14h4" />
                  </svg>
                </span>
                <p className="text-[0.82rem] leading-7 text-plum-deep">
                  <strong className="font-semibold">{t(locale, "product.archivedNoteStrong")}</strong>{" "}
                  {t(locale, "product.archivedNote")}
                </p>
              </div>
            )}

            <div
              className="prose-dey mt-6"
              dangerouslySetInnerHTML={{ __html: text.description }}
            />

            <dl className="mt-8 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-plum/10 bg-white/70 p-4">
                <dt className="text-[0.68rem] text-ink-soft">{t(locale, "product.baked")}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {formatDate(product.bakingDate, locale)}
                </dd>
              </div>
              <div className="rounded-2xl border border-plum/10 bg-white/70 p-4">
                <dt className="text-[0.68rem] text-ink-soft">{t(locale, "product.category")}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">{categoryLabel(product.category, locale)}</dd>
              </div>
              <div className="rounded-2xl border border-plum/10 bg-white/70 p-4">
                <dt className="text-[0.68rem] text-ink-soft">{t(locale, "product.ingredientsCount")}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-ink">
                  {t(locale, "product.unit", { n: formatNumber(ingredients.length, locale) })}
                </dd>
              </div>
              <div className="rounded-2xl border border-plum/10 bg-white/70 p-4">
                <dt className="text-[0.68rem] text-ink-soft">{t(locale, "product.status")}</dt>
                <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-ink">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${product.isArchived ? "bg-plum/50" : "bg-goose"}`}
                  />
                  {product.isArchived
                    ? t(locale, "product.statusArchived")
                    : t(locale, "product.statusActive")}
                </dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </div>

      {/* Baking record */}
      <section className="wrap mt-16 md:mt-24">
        <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{t(locale, "product.recordEyebrow")}</p>
              <h2 className="mt-4 text-[1.7rem] leading-tight text-plum-deep md:text-[2.2rem]">
                {t(locale, "product.recordTitle")}
              </h2>
            </div>
            <span className="hidden text-xs text-ink-soft sm:block">
              {t(locale, "product.recordNote")}
            </span>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <div className="h-full rounded-[32px] border border-plum/10 bg-white/70 p-7">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-plum-deep">
                  {t(locale, "product.ingredients")}
                </h3>
                <span className="text-[0.68rem] text-ink-soft">
                  {t(locale, "product.unit", { n: formatNumber(ingredients.length, locale) })}
                </span>
              </div>
              <div className="mt-5 h-px bg-plum/10" />
              {ingredients.length > 0 ? (
                <ul className="mt-5 space-y-2.5">
                  {ingredients.map((item) => (
                    <li key={item} className="flex items-center gap-3 text-[0.88rem] text-ink-soft">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-goose" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-5 text-sm text-ink-soft">{t(locale, "product.noIngredients")}</p>
              )}

              <div className="mt-8 rounded-2xl bg-mint/30 p-4">
                <p className="text-[0.68rem] tracking-[0.18em] text-plum/70">
                  {t(locale, "product.dateBaked")}
                </p>
                <p className="mt-2 text-lg font-semibold text-plum-deep">
                  {formatDate(product.bakingDate, locale)}
                </p>
                <p className="mt-1 text-[0.7rem] text-ink-soft">
                  {t(locale, "product.updated", {
                    date: formatDate(product.updatedAt.slice(0, 10), locale),
                  })}
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="relative h-full overflow-hidden rounded-[32px] bg-plum-night p-7 text-cream/75 md:p-9">
              <div
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{
                  background:
                    "radial-gradient(45% 45% at 85% 10%, rgba(192,132,252,0.30), transparent 70%), radial-gradient(40% 40% at 10% 90%, rgba(167,243,208,0.14), transparent 70%)",
                }}
                aria-hidden="true"
              />
              <div className="relative">
                <span className="font-display text-6xl leading-none text-lilac/40" aria-hidden="true">
                  &ldquo;
                </span>
                <h3 className="mt-2 text-lg font-semibold text-cream">{t(locale, "product.story")}</h3>
                <div className="mt-4 space-y-4 text-[0.92rem] leading-8 text-cream/70">
                  {historyParagraphs.length > 0 ? (
                    historyParagraphs.map((paragraph) => (
                      <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                    ))
                  ) : (
                    <p>{t(locale, "product.noStory")}</p>
                  )}
                </div>
                <div className="mt-8 flex items-center gap-3 border-t border-cream/10 pt-5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac/15 font-display text-base text-lilac">
                    D
                  </span>
                  <div>
                    <p className="text-[0.78rem] font-medium text-cream">{t(locale, "product.notebook")}</p>
                    <p className="text-[0.68rem] text-cream/40">
                      {t(locale, "product.pageOf", { n: formatNumber(ingredients.length, locale) })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 pb-4">
          <Link href={localePath(locale, "/catalog")} className="btn btn-ghost btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
            {t(locale, "product.backToArchive")}
          </Link>
          <Link
            href={localePath(locale, `/catalog?category=${encodeURIComponent(product.category)}`)}
            className="text-sm text-plum transition hover:text-plum-deep"
          >
            {t(locale, "product.otherInCategory", { category: categoryLabel(product.category, locale) })}
          </Link>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="wrap mt-16 md:mt-24 pb-10">
          <Reveal>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow">{t(locale, "product.otherInCategory", { category: categoryName })}</p>
                <h2 className="mt-4 text-[1.7rem] leading-tight text-plum-deep md:text-[2.2rem]">
                  {t(locale, "product.otherInCategory", { category: categoryName })}
                </h2>
              </div>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item, index) => (
                <Reveal key={item.id} delay={Math.min(index, 3) * 80}>
                  <ProductCard product={item} locale={locale} />
                </Reveal>
              ))}
            </div>
          </Reveal>
        </section>
      )}
    </article>
  );
}
