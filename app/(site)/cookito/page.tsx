import type { Metadata } from "next";
import Link from "next/link";
import { CookitoBuilder } from "@/components/cookito-builder";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, breadcrumbLabels, JsonLd } from "@/components/structured-data";
import { getCookitoConfig } from "@/lib/cookito";
import { localePath, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/cookito";
  const title = t(locale, "cookito.metaTitle");
  const description = t(locale, "cookito.metaDesc");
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

export default async function CookitoPage() {
  const locale = await getLocale();
  const config = await getCookitoConfig().catch(() => null);

  const crumbs = breadcrumbLabels(locale);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: crumbs.home, path: localePath(locale, "/") },
          { name: crumbs.cookito, path: localePath(locale, "/cookito") },
        ])}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "nav.cookito")}</span>
        </nav>

        <div className="mt-8 max-w-2xl">
          <p className="eyebrow">{t(locale, "cookito.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "cookito.title")}
          </h1>
          <p className="mt-4 text-sm leading-8 text-ink-soft">{t(locale, "cookito.intro")}</p>
        </div>

        <Reveal className="mt-10">
          <div className="rounded-[38px] border border-plum/10 bg-white/60 p-6 md:p-10">
            <CookitoBuilder locale={locale} config={config} />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
