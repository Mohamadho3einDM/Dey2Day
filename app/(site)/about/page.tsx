import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Tilt } from "@/components/tilt";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, JsonLd } from "@/components/structured-data";
import { localizeSettings, localePath, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/about";
  const title = t(locale, "about.metaTitle");
  const description = t(locale, "about.metaDesc");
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

export default async function AboutPage() {
  const locale = await getLocale();
  const settings = localizeSettings(await getSettings(), locale);
  const atelierParagraphs = settings.atelierStory
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t(locale, "breadcrumb.home"), path: localePath(locale, "/") },
          { name: t(locale, "about.title"), path: localePath(locale, "/about") },
        ])}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "about.title")}</span>
        </nav>

        <div className="mt-8 max-w-2xl">
          <p className="eyebrow">{t(locale, "about.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "about.title")}
          </h1>
          <p className="mt-4 text-sm leading-8 text-ink-soft">{t(locale, "about.intro")}</p>
        </div>

        <section className="mt-12 grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="absolute -bottom-4 -start-4 h-full w-full rounded-[30px] border border-plum/15" />
              <Tilt className="relative aspect-[4/3] rounded-[30px] shadow-[var(--shadow-soft)]" max={8}>
                <Image
                  src={settings.atelierImage || "/images/atelier.jpg"}
                  alt={settings.atelierImageAlt || t(locale, "home.atelierAlt")}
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
            {settings.atelierEyebrow && <p className="eyebrow">{settings.atelierEyebrow}</p>}
            <h2 className="mt-4 text-[1.8rem] leading-[1.4] text-plum-deep md:text-[2.3rem]">
              {settings.atelierTitle}
              {settings.atelierAccent && <span className="text-lilac"> {settings.atelierAccent}</span>}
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
        </section>

        <section className="mt-12 pb-8">
          <p className="text-sm leading-8 text-ink-soft">{settings.aboutShort}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={localePath(locale, "/catalog")} className="btn btn-primary">
              {t(locale, "home.ctaArchive")}
            </Link>
            <Link href={localePath(locale, "/contact")} className="btn btn-ghost">
              {t(locale, "contact.title")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
