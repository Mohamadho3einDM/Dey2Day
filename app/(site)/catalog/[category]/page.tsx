import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, breadcrumbLabels, JsonLd, itemListJsonLd } from "@/components/structured-data";
import { formatNumber } from "@/lib/format";
import { localePath, t } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import { getLocale } from "@/lib/locale";
import { getCategories, listProducts } from "@/lib/products";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: rawCategory } = await params;
  const category = decodeURIComponent(rawCategory);
  const locale = await getLocale();
  const categories = await getCategories();
  if (!categories.some((item) => item.category === category)) notFound();

  const label = categoryLabel(category, locale);
  const path = `/catalog/${category}`;
  const title = `${label} — ${t(locale, "catalog.metaTitle")}`;
  const description = t(locale, "catalog.metaDesc");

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
      images: [{ url: "/brand/dey-logo.webp", width: 1254, height: 1254, alt: "Dey2day" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/brand/dey-logo.webp"],
    },
  };
}

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category: rawCategory } = await params;
  const category = decodeURIComponent(rawCategory);
  const locale = await getLocale();
  const categories = await getCategories();

  if (!categories.some((item) => item.category === category)) notFound();

  const products = await listProducts({ category });
  const label = categoryLabel(category, locale);
  const crumbs = breadcrumbLabels(locale);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: crumbs.home, path: localePath(locale, "/") },
          { name: crumbs.archive, path: localePath(locale, "/catalog") },
          { name: label, path: localePath(locale, `/catalog/${category}`) },
        ])}
      />
      {products.length > 0 ? (
        <JsonLd data={itemListJsonLd(products, locale, `/catalog/${category}`)} />
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <Link href={localePath(locale, "/catalog")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.archive")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{label}</span>
        </nav>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="eyebrow">{t(locale, "catalog.eyebrow")}</p>
            <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
              {label}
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
