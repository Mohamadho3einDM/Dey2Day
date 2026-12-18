import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, faqJsonLd, JsonLd } from "@/components/structured-data";
import { parseFaqItems } from "@/lib/site-settings";
import { localizeSettings, localePath, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/faq";
  const title = t(locale, "faq.metaTitle");
  const description = t(locale, "faq.metaDesc");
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

export default async function FaqPage() {
  const locale = await getLocale();
  const settings = localizeSettings(await getSettings(), locale);
  const faqItems = parseFaqItems(settings.faqItems).filter((item) => item.q.trim() && item.a.trim());
  const faq = faqJsonLd(settings);

  return (
    <div className="relative">
      {faq && <JsonLd data={faq} />}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t(locale, "breadcrumb.home"), path: localePath(locale, "/") },
          { name: t(locale, "faq.title"), path: localePath(locale, "/faq") },
        ])}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "faq.title")}</span>
        </nav>

        <div className="mt-8 max-w-2xl">
          <p className="eyebrow">{t(locale, "faq.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "faq.title")}
          </h1>
          <p className="mt-4 text-sm leading-8 text-ink-soft">{t(locale, "faq.intro")}</p>
        </div>

        <Reveal className="mt-10">
          <div className="rounded-[38px] border border-plum/10 bg-white/60 p-6 md:p-10">
            <dl className="space-y-6">
              {faqItems.map((item, index) => (
                <div key={`${item.q}-${index}`} className="border-b border-plum/10 pb-6 last:border-0 last:pb-0">
                  <dt className="text-[1.05rem] font-semibold leading-7 text-plum-deep">{item.q}</dt>
                  <dd className="mt-2 text-sm leading-8 text-ink-soft">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>

        <div className="mt-8 pb-4">
          <Link href={localePath(locale, "/contact")} className="btn btn-primary">
            {t(locale, "contact.title")}
          </Link>
        </div>
      </div>
    </div>
  );
}
