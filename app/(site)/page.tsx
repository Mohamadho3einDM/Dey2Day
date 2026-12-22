import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BrandWordmark } from "@/components/brand-wordmark";
import { HeroShowcase } from "@/components/hero-showcase";
import { PartyPacks } from "@/components/party-packs";
import { Testimonials } from "@/components/testimonials";
import { AnimatedCounters } from "@/components/animated-counters";
import { LatestJournal } from "@/components/latest-journal";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { faqJsonLd, JsonLd, websiteJsonLd, journalItemListJsonLd } from "@/components/structured-data";
import { Tilt } from "@/components/tilt";
import { formatNumber } from "@/lib/format";
import { localizeSettings, localePath, t } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import { getLocale } from "@/lib/locale";
import { getArchiveStats, getCategories, listProducts } from "@/lib/products";
import { listJournalPosts } from "@/lib/journal";
import { getSettings } from "@/lib/settings";
import { getHomeStats } from "@/lib/home-stats";
import { parseHeroSlides } from "@/lib/site-settings";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/";
  const title = t(locale, "home.metaTitle");
  const description = t(locale, "home.metaDesc");
  const image = "/brand/dey-logo.webp";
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

const CATEGORY_WASH: Record<string, string> = {
  کیک: "from-lilac/25 via-blush/40 to-white",
  نان: "from-mint/40 via-goose/10 to-white",
  شیرینی: "from-blush/45 via-lilac/15 to-white",
  کوکی: "from-goose/15 via-mint/35 to-white",
};

export default async function HomePage() {
  const locale = await getLocale();
  const active = await listProducts({ status: "active" });
  const featured = active.filter((product) => product.isFeatured).slice(0, 3);
  const showcase = featured.length > 0 ? featured : active.slice(0, 3);
  const archived = await listProducts({ status: "archived", limit: 2 });
  const latestJournal = (await listJournalPosts()).slice(0, 3);
  const categories = await getCategories();
  const stats = await getArchiveStats();
  const settings = localizeSettings(await getSettings(), locale);
  const heroSlides = parseHeroSlides(settings.heroSlides);
  const liveStats = await getHomeStats();
  const atelierParagraphs = settings.atelierStory
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const faq = faqJsonLd(settings);
  const journalLd = latestJournal.length > 0 ? journalItemListJsonLd(latestJournal, locale, "/journal") : null;

  return (
    <>
      <JsonLd data={websiteJsonLd(settings.brandName, settings.aboutShort)} />
      {faq && <JsonLd data={faq} />}
      {journalLd && <JsonLd data={journalLd} />}
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="hero-glow pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "linear-gradient(to left, rgba(128,0,128,0.05) 1px, transparent 1px)",
            backgroundSize: "120px 100%",
          }}
          aria-hidden="true"
        />

        <div className="wrap relative grid items-center gap-14 pb-20 pt-12 md:grid-cols-[1.05fr_0.95fr] md:gap-10 md:pb-28 md:pt-16">
          <div>
            <p className="eyebrow">{settings.heroEyebrow}</p>

            <h1 className="mt-6 font-display text-[clamp(3.6rem,10vw,7.2rem)] leading-[0.88] tracking-[-0.03em] text-plum-deep">
              <BrandWordmark />
            </h1>

            <div className="mt-6 flex items-center gap-4">
              <span className="text-xl font-semibold text-plum">
                {t(locale, "home.heroTagline")}
              </span>
              <span className="h-px w-10 bg-plum/25" />
              <span className="text-xs tracking-[0.2em] text-ink-soft">{settings.tagline}</span>
            </div>

            <p className="mt-6 max-w-md text-[1.02rem] leading-9 text-ink-soft">
              {settings.heroIntro}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href={localePath(locale, "/catalog")} className="btn btn-primary">
                {t(locale, "home.ctaArchive")}
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5" />
                  <path d="m11 6-6 6 6 6" />
                </svg>
              </Link>
              <Link href={localePath(locale, "/about")} className="btn btn-ghost">
                {t(locale, "home.ctaStory")}
              </Link>
            </div>

            <dl className="mt-11 grid max-w-md grid-cols-3 gap-5 border-t border-plum/10 pt-6">
              <div>
                <dt className="text-[0.7rem] leading-5 text-ink-soft">
                  {t(locale, "home.statRecipes")}
                </dt>
                <dd className="mt-1 text-xl font-semibold text-plum-deep">
                  {formatNumber(stats.total, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] leading-5 text-ink-soft">
                  {t(locale, "home.statCategories")}
                </dt>
                <dd className="mt-1 text-xl font-semibold text-plum-deep">
                  {formatNumber(categories.length, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] leading-5 text-ink-soft">
                  {t(locale, "home.statArchived")}
                </dt>
                <dd className="mt-1 text-xl font-semibold text-plum-deep">
                  {formatNumber(stats.archived, locale)}
                </dd>
              </div>
            </dl>
          </div>

          <HeroShowcase slides={heroSlides} locale={locale} />
        </div>
      </section>

      {/* Featured */}
      <section className="wrap pb-8 pt-6 md:pb-14 md:pt-10">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              {settings.featuredEyebrow && (
                <p className="eyebrow">{settings.featuredEyebrow}</p>
              )}
              {settings.featuredTitle && (
                <h2 className="mt-4 text-[1.85rem] leading-tight text-plum-deep md:text-[2.4rem]">
                  {settings.featuredTitle}
                </h2>
              )}
              {settings.featuredDesc && (
                <p className="mt-3 max-w-lg text-sm leading-8 text-ink-soft">
                  {settings.featuredDesc}
                </p>
              )}
            </div>
            <Link
              href={localePath(locale, "/catalog")}
              className="group inline-flex items-center gap-2 text-sm font-medium text-plum"
            >
              {t(locale, "home.allProducts")}
              <span className="grid h-8 w-8 place-items-center rounded-full border border-plum/20 transition group-hover:bg-plum group-hover:text-white">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5" />
                  <path d="m11 6-6 6 6 6" />
                </svg>
              </span>
            </Link>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {showcase.map((product, index) => (
            <Reveal key={product.id} delay={index * 90}>
              <ProductCard product={product} eager={index === 0} locale={locale} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="wrap py-14 md:py-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-[38px] border border-plum/10 bg-gradient-to-l from-lilac-soft/70 via-white to-mint/25 p-7 md:p-12">
            <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-blush/40 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="eyebrow">{t(locale, "home.browseEyebrow")}</p>
                <h2 className="mt-4 text-[1.8rem] leading-tight text-plum-deep md:text-[2.2rem]">
                  {t(locale, "home.browseTitle")}
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-7 text-ink-soft">
                {t(locale, "home.browseDesc")}
              </p>
            </div>

            <div className="relative mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => {
                const wash = CATEGORY_WASH[category.category] ?? "from-lilac/20 to-white";
                return (
                  <Link
                    key={category.category}
                    href={localePath(locale, `/catalog?category=${encodeURIComponent(category.category)}`)}
                    className={`group relative overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br ${wash} p-5 transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_45px_-30px_rgba(74,18,70,0.5)]`}
                  >
                    <span className="font-display text-lg italic text-plum/50">{categoryLabel(category.category, locale)}</span>
                    <p className="mt-6 text-lg font-semibold text-plum-deep">
                      {categoryLabel(category.category, locale)}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink-soft">
                        {t(locale, "home.recipeUnit", {
                          n: formatNumber(category.count, locale),
                        })}
                      </span>
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/70 text-plum transition group-hover:bg-plum group-hover:text-white">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M19 12H5" />
                          <path d="m11 6-6 6 6 6" />
                        </svg>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Atelier story */}
      <section id="atelier" className="wrap scroll-mt-28 py-8 md:py-16">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="absolute -bottom-4 -start-4 h-full w-full rounded-[30px] border border-plum/15" />
              <Tilt
                className="relative aspect-[4/3] rounded-[30px] shadow-[var(--shadow-soft)]"
                max={8}
              >
                <Image
                  src={settings.atelierImage || "/images/atelier.jpg"}
                  alt={settings.atelierImageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="rounded-[30px] object-cover"
                />
              </Tilt>
              {settings.atelierCaption && (
                <div className="absolute bottom-4 end-4 rounded-full border border-white/60 bg-white/85 px-4 py-2 text-[0.7rem] font-medium text-plum-deep backdrop-blur">
                  {settings.atelierCaption}
                </div>
              )}
            </div>
          </Reveal>

          <Reveal delay={120}>
            {settings.atelierEyebrow && (
              <p className="eyebrow">{settings.atelierEyebrow}</p>
            )}
            <h2 className="mt-4 text-[1.8rem] leading-[1.4] text-plum-deep md:text-[2.3rem]">
              {settings.atelierTitle}
              {settings.atelierAccent && (
                <span className="text-lilac"> {settings.atelierAccent}</span>
              )}
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-8 text-ink-soft">
              {atelierParagraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 flex items-center gap-4 rounded-2xl border border-plum/10 bg-white/60 p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lilac-soft font-display text-xl text-plum">
                D
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{settings.founderName}</p>
                <p className="mt-0.5 text-xs text-ink-soft">{settings.founderRole}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Live stats above the party and event packs */}
      <section className="wrap pb-2 pt-6 md:pb-4 md:pt-10">
        <Reveal>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: t(locale, "home.statVisits"), value: liveStats.visits, tone: "from-lilac/25 via-white to-white" },
              { label: t(locale, "home.statCenters"), value: liveStats.centers, tone: "from-mint/40 via-white to-white" },
              { label: t(locale, "home.statSales"), value: liveStats.sales, tone: "from-blush/40 via-white to-white" },
            ].map((item) => (
              <div
                key={item.label}
                className={`relative overflow-hidden rounded-3xl border border-plum/10 bg-gradient-to-bl ${item.tone} p-5 text-center`}
              >
                <span className="pointer-events-none absolute -end-8 -top-10 h-24 w-24 rounded-full bg-lilac/20 blur-2xl" aria-hidden="true" />
                <p className="relative text-[0.74rem] text-ink-soft">{item.label}</p>
                <p className="relative mt-2 font-display text-[1.7rem] leading-none text-plum-deep">
                  {formatNumber(item.value, locale)}
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Cookito */}
      <PartyPacks settings={settings} locale={locale} />

      <section className="wrap pb-4">
        <Reveal>
          <div className="relative overflow-hidden rounded-[38px] border border-plum/10 bg-gradient-to-l from-lilac-soft/70 via-white to-blush/25 p-7 md:p-12">
            <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full bg-lilac/30 blur-3xl" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="eyebrow">{t(locale, "home.cookitoEyebrow")}</p>
                <h2 className="mt-4 text-[1.8rem] leading-tight text-plum-deep md:text-[2.2rem]">
                  {t(locale, "home.cookitoTitle")}
                </h2>
                <p className="mt-3 text-sm leading-8 text-ink-soft">
                  {t(locale, "home.cookitoDesc")}
                </p>
              </div>
              <Link href={localePath(locale, "/cookito")} className="btn btn-primary">
                {t(locale, "home.cookitoCta")}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Archive teaser */}
      {archived.length > 0 && (
        <section className="wrap py-14 md:py-20">
          <Reveal>
            <div className="rounded-[38px] border border-plum/10 bg-white/60 p-7 md:p-10">
              <div className="flex flex-wrap items-end justify-between gap-5">
                <div>
                  <p className="eyebrow">{t(locale, "home.vaultEyebrow")}</p>
                  <h2 className="mt-4 text-[1.7rem] leading-tight text-plum-deep md:text-[2.1rem]">
                    {t(locale, "home.vaultTitle")}
                  </h2>
                </div>
                <Link
                  href={localePath(locale, "/catalog?status=archived")}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-plum"
                >
                  {t(locale, "home.vaultAll")}
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-plum/20 transition group-hover:bg-plum group-hover:text-white">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 12H5" />
                      <path d="m11 6-6 6 6 6" />
                    </svg>
                  </span>
                </Link>
              </div>

              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {archived.map((product) => (
                  <ProductCard key={product.id} product={product} locale={locale} />
                ))}
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* Animated counters */}
      <AnimatedCounters locale={locale} total={stats.total} categories={categories.length} archived={stats.archived} />

      {/* Latest journal */}
      <LatestJournal locale={locale} posts={latestJournal} />

      {/* Testimonials */}
      <Testimonials locale={locale} settings={settings} />

      {/* Closing CTA */}
      <section className="wrap pb-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] bg-plum-night px-7 py-12 text-center md:py-16">
            <div className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  "radial-gradient(40% 60% at 20% 20%, rgba(192,132,252,0.35), transparent 70%), radial-gradient(35% 55% at 85% 80%, rgba(167,243,208,0.18), transparent 70%)",
              }}
            />
            <div className="relative">
              <p className="font-display text-sm italic tracking-[0.2em] text-lilac/80">
                {t(locale, "home.closingEyebrow")}
              </p>
              <h2 className="mx-auto mt-4 max-w-xl text-[1.7rem] leading-[1.5] text-cream md:text-[2.2rem]">
                {t(locale, "home.closingTitle")}
              </h2>
              <Link href={localePath(locale, "/catalog")} className="btn btn-primary mt-8">
                {t(locale, "home.closingCta")}
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
