import type { Metadata } from "next";
import Link from "next/link";
import { faDigits, telHref } from "@/lib/format";
import { Reveal } from "@/components/reveal";
import { breadcrumbJsonLd, JsonLd } from "@/components/structured-data";
import { parseContacts, parseEmails } from "@/lib/site-settings";
import { localizeSettings, localePath, t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/contact";
  const title = t(locale, "contact.metaTitle");
  const description = t(locale, "contact.metaDesc");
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

const SOCIAL_KEYS = ["instagram", "telegram", "rubika", "bale", "eitaa", "pinterest"] as const;

export default async function ContactPage() {
  const locale = await getLocale();
  const settings = localizeSettings(await getSettings(), locale);
  const contacts = parseContacts(settings.contacts);
  const emails = parseEmails(settings.emails);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t(locale, "breadcrumb.home"), path: localePath(locale, "/") },
          { name: t(locale, "contact.title"), path: localePath(locale, "/contact") },
        ])}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "contact.title")}</span>
        </nav>

        <div className="mt-8 max-w-2xl">
          <p className="eyebrow">{t(locale, "contact.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "contact.title")}
          </h1>
          <p className="mt-4 text-sm leading-8 text-ink-soft">{t(locale, "contact.intro")}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className="rounded-[38px] border border-plum/10 bg-white/60 p-6 md:p-8">
              <h2 className="text-lg font-semibold text-plum-deep">{t(locale, "contact.call")}</h2>
              <ul className="mt-4 space-y-3">
                {contacts.map((contact) => (
                  <li key={contact.phone + contact.name} className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-ink">{contact.name}</span>
                    <a href={telHref(contact.phone)} dir="ltr" className="text-sm text-plum transition hover:text-plum-deep">
                      {locale === "fa" ? faDigits(contact.phone) : contact.phone}
                    </a>
                  </li>
                ))}
              </ul>

              <h2 className="mt-6 text-lg font-semibold text-plum-deep">{t(locale, "contact.whatsapp")}</h2>
              <ul className="mt-4 space-y-3">
                {contacts
                  .filter((contact) => contact.whatsapp)
                  .map((contact) => (
                    <li key={contact.whatsapp + contact.name}>
                      <a
                        href={contact.whatsapp}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-2 text-sm text-plum transition hover:text-plum-deep"
                      >
                        {contact.name}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="rounded-[38px] border border-plum/10 bg-white/60 p-6 md:p-8">
              {emails.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-plum-deep">{locale === "fa" ? "ایمیل" : locale === "ar" ? "البريد الإلكتروني" : "Email"}</h2>
                  <ul className="mt-4 space-y-2">
                    {emails.map((email) => (
                      <li key={email}>
                        <a href={`mailto:${email}`} dir="ltr" className="block text-start text-sm text-plum transition hover:text-plum-deep">
                          {email}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {settings.address && (
                <div className="mt-6">
                  <h2 className="text-lg font-semibold text-plum-deep">{locale === "fa" ? "آدرس" : locale === "ar" ? "العنوان" : "Address"}</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-8 text-ink-soft">{settings.address}</p>
                </div>
              )}

              {settings.hours && (
                <div className="mt-6">
                  <h2 className="text-lg font-semibold text-plum-deep">{locale === "fa" ? "ساعات کاری" : locale === "ar" ? "ساعات العمل" : "Hours"}</h2>
                  <p className="mt-3 text-sm leading-8 text-ink-soft">{settings.hours}</p>
                </div>
              )}

              <div className="mt-6 flex items-center gap-3">
                {SOCIAL_KEYS.map((key) => {
                  const href = settings[key].trim();
                  if (!href) return null;
                  return (
                    <a
                      key={key}
                      href={href}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={t(locale, `social.${key}`)}
                      className="grid h-10 w-10 place-items-center rounded-full border border-plum/15 text-plum transition hover:bg-plum hover:text-white"
                    >
                      <span className="text-xs">{t(locale, `social.${key}`).slice(0, 2)}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-8 pb-4">
          <Link href={localePath(locale, "/faq")} className="btn btn-ghost">
            {t(locale, "faq.title")}
          </Link>
        </div>
      </div>
    </div>
  );
}
