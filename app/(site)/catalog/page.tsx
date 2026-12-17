import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogFilters } from "@/components/catalog-filters";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, breadcrumbLabels, JsonLd, itemListJsonLd } from "@/components/structured-data";
import { formatNumber } from "@/lib/format";
import { localePath, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getCategories, listProducts } from "@/lib/products";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";
import type { ProductStatusFilter } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/catalog";
  const title = t(locale, "catalog.metaTitle");
  const description = t(locale, "catalog.metaDesc");
  const products = await listProducts({});
  const firstCover = products
    .map((product) => product.media.find((item) => item.type === "image")?.url)
    .find(Boolean);
  const image = firstCover
    ? firstCover.startsWith("/")
      ? absoluteUrl(firstCover)
      : firstCover
    : "/brand/dey-logo.webp";
  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      title,
      description,
      url: absoluteUrl(localePath(locale, path)),
      type: "website",
      siteName: "Dey2day",
      locale: locale === "fa" ? "fa_IR" : locale === "ar" ? "ar_EG" : "en_US",
      images: [{ url: image, width: 1254, height: 1254, alt: "Dey2day" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

interface CatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const locale = await getLocale();
  const q = typeof params.q === "string" ? params.q : "";
  const category = typeof params.category === "string" ? params.category : "all";
  const rawStatus = typeof params.status === "string" ? params.status : "all";
  const status: ProductStatusFilter =
    rawStatus === "active" || rawStatus === "archived" ? rawStatus : "all";

  const products = await listProducts({ q, category, status });
  const categories = await getCategories();

  const heading =
    status === "archived"
      ? t(locale, "catalog.headingArchived")
      : status === "active"
        ? t(locale, "catalog.headingActive")
        : t(locale, "catalog.headingAll");

  const crumbs = breadcrumbLabels(locale);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: crumbs.home, path: localePath(locale, "/") },
          { name: crumbs.archive, path: localePath(locale, "/catalog") },
        ])}
      />
      {products.length > 0 ? (
        <JsonLd data={itemListJsonLd(products, locale, "/catalog")} />
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "breadcrumb.archive")}</span>
        </nav>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="eyebrow">{t(locale, "catalog.eyebrow")}</p>
            <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
              {heading}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-8 text-ink-soft">
              {t(locale, "catalog.intro")}
            </p>
          </div>
          <div className="hidden text-end md:block">
            <p className="font-display text-6xl italic leading-none text-plum/10">Dey</p>
            <p className="mt-2 text-[0.7rem] tracking-[0.24em] text-plum/50">
              {t(locale, "catalog.records", { n: formatNumber(products.length, locale) })}
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Suspense
            fallback={
              <div className="h-40 rounded-[28px] border border-plum/10 bg-white/60" aria-hidden="true" />
            }
          >
            <CatalogFilters categories={categories} total={products.length} locale={locale} />
          </Suspense>
        </div>

        <div className="mt-10 pb-4">
          {products.length > 0 ? (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product, index) => (
                <Reveal key={product.id} delay={Math.min(index, 5) * 70}>
                  <ProductCard product={product} eager={index < 3} locale={locale} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-[32px] border border-dashed border-plum/20 bg-white/50 px-6 py-20 text-center">
              <p className="font-display text-4xl italic text-plum/30">Nothing here</p>
              <h2 className="mt-4 text-lg font-semibold text-plum-deep">
                {t(locale, "catalog.emptyTitle")}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-ink-soft">
                {t(locale, "catalog.emptyDesc")}
              </p>
              <Link href={localePath(locale, "/catalog")} className="btn btn-ghost btn-sm mt-6">
                {t(locale, "catalog.emptyCta")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
