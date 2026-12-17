import type { Metadata } from "next";
import Link from "next/link";
import { localizeSettings, localePath, t } from "@/lib/i18n";
import { breadcrumbJsonLd, JsonLd } from "@/components/structured-data";
import { getLocale } from "@/lib/locale";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/privacy";
  const title = t(locale, "privacy.metaTitle");
  const description = t(locale, "privacy.metaDesc");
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

export default async function PrivacyPage() {
  const locale = await getLocale();
  const settings = localizeSettings(await getSettings(), locale);
  const updated = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const sections = [
    { title: t(locale, "privacy.s1Title"), body: t(locale, "privacy.s1Body") },
    { title: t(locale, "privacy.s2Title"), body: t(locale, "privacy.s2Body") },
    { title: t(locale, "privacy.s3Title"), body: t(locale, "privacy.s3Body") },
    { title: t(locale, "privacy.s4Title"), body: t(locale, "privacy.s4Body") },
    { title: t(locale, "privacy.s5Title"), body: t(locale, "privacy.s5Body") },
  ];

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t(locale, "breadcrumb.home"), path: localePath(locale, "/") },
          { name: t(locale, "privacy.title"), path: localePath(locale, "/privacy") },
        ])}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "privacy.title")}</span>
        </nav>

        <div className="mt-8 max-w-2xl">
          <p className="eyebrow">{t(locale, "privacy.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "privacy.title")}
          </h1>
          <p className="mt-3 text-xs text-ink-soft">
            {t(locale, "privacy.updated", { date: updated })}
          </p>
          <p className="mt-6 text-sm leading-8 text-ink-soft">
            {t(locale, "privacy.intro", { brand: settings.brandName })}
          </p>

          {sections.map((section) => (
            <section key={section.title} className="mt-10">
              <h2 className="text-lg font-semibold text-plum-deep">{section.title}</h2>
              <p className="mt-3 text-sm leading-8 text-ink-soft">{section.body}</p>
            </section>
          ))}

          <section className="mt-10 pb-4">
            <h2 className="text-lg font-semibold text-plum-deep">
              {t(locale, "privacy.s6Title")}
            </h2>
            <p className="mt-3 text-sm leading-8 text-ink-soft">
              {t(locale, "privacy.s6Body")}
            </p>
            <p className="mt-3 space-y-1 text-sm leading-8">
              <a href="mailto:info@deytoday.ir" dir="ltr" className="block text-start text-plum transition hover:text-plum-deep">
                info@deytoday.ir
              </a>
              <a href="mailto:admin@deytoday.ir" dir="ltr" className="block text-start text-plum transition hover:text-plum-deep">
                admin@deytoday.ir
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
