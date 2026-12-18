import Link from "next/link";
import { BrandWordmark } from "./brand-wordmark";
import { faDigits, telHref } from "@/lib/format";
import { localePath, t, type Locale } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import { parseContacts, parseEmails, parsePartyPacks, type SiteSettings } from "@/lib/site-settings";

const SOCIAL_ICONS = {
  instagram: {
    path: "M12 2.2c2.7 0 3 0 4.1.1 1 0 1.7.2 2.3.4.6.3 1.1.6 1.6 1.1.5.5.8 1 1.1 1.6.2.6.3 1.3.4 2.3.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c0 1-.2 1.7-.4 2.3-.3.6-.6 1.1-1.1 1.6-.5.5-1 .8-1.6 1.1-.6.2-1.3.3-2.3.4-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-1 0-1.7-.2-2.3-.4-.6-.3-1.1-.6-1.6-1.1-.5-.5-.8-1-1.1-1.6-.2-.6-.3-1.3-.4-2.3C2.2 15 2.2 14.7 2.2 12s0-3 .1-4.1c0-1 .2-1.7.4-2.3.3-.6.6-1.1 1.1-1.6.5-.5 1-.8 1.6-1.1.6-.2 1.3-.3 2.3-.4C9 2.2 9.3 2.2 12 2.2Zm0 1.8c-2.6 0-2.9 0-4 .1-.9 0-1.4.2-1.7.3-.4.2-.7.4-1 .7-.3.3-.5.6-.7 1-.1.3-.3.8-.3 1.7-.1 1.1-.1 1.4-.1 4s0 2.9.1 4c0 .9.2 1.4.3 1.7.2.4.4.7.7 1 .3.3.6.5 1 .7.3.1.8.3 1.7.3 1.1.1 1.4.1 4 .1s2.9 0 4-.1c.9 0 1.4-.2 1.7-.3.4-.2.7-.4 1-.7.3-.3.5-.6.7-1 .1-.3.3-.8.3-1.7.1-1.1.1-1.4.1-4s0-2.9-.1-4c0-.9-.2-1.4-.3-1.7-.2-.4-.4-.7-.7-1-.3-.3-.6-.5-1-.7-.3-.1-.8-.3-1.7-.3-1.1-.1-1.4-.1-4-.1Zm0 3.1a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 8.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm6.4-8.4a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0Z",
  },
  telegram: {
    path: "M21.9 4.3 18.8 19c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.3 12.7l-4.8-1.5c-1-.3-1-1 .2-1.5l18.8-7.3c.9-.3 1.6.2 1.4 1.9Z",
  },
  rubika: {
    path: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.4 7.1-1.7 6.1c-.1.5-.5.6-.8.4l-2.1-1.6-1 .9c-.1.1-.2.2-.5.2l.2-2.2 4-3.6c.2-.2 0-.2-.3-.1l-5 3.1-2.1-.7c-.5-.1-.5-.4.1-.7l8.2-3.1c.4-.2 1.1.1 1 .3Z",
  },
  bale: {
    path: "M12 2.2A9.8 9.8 0 0 0 2.2 12c0 1.8.5 3.4 1.3 4.8L2.4 21.6l4.9-1.1A9.8 9.8 0 1 0 12 2.2Zm0 17.6a7.8 7.8 0 0 1-4-1.1l-.4-.2-2.4.5.5-2.3-.2-.3A7.8 7.8 0 1 1 12 19.8ZM7.6 10.3a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm4.4 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Zm4.4 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z",
  },
  eitaa: {
    path: "M12 2.2A9.8 9.8 0 0 0 2.2 12c0 1.8.5 3.4 1.3 4.8L2.4 21.6l4.9-1.1A9.8 9.8 0 1 0 12 2.2Zm0 17.6a7.8 7.8 0 0 1-4-1.1l-.4-.2-2.4.5.5-2.3-.2-.3A7.8 7.8 0 1 1 12 19.8Zm5.1-12.8-7.9 3.1c-.6.2-.6.9 0 1.1l2 .7.6 2.1c.2.6.9.6 1.1.1l.3-.7 1.4.7c.5.2 1-.1 1.1-.6l1.6-5.6c.2-.6-.4-1.1-.9-.9Z",
  },
  pinterest: {
    path: "M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.5-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.9 0-2.6-1.8-4.4-4.5-4.4-3 0-4.8 2.3-4.8 4.6 0 .9.3 1.9.8 2.4.1.1.1.2.1.3l-.3 1.1c0 .2-.2.3-.4.2-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1.1 0-2.1-.6-2.4-1.2l-.6 2.5c-.2.9-.8 2-1.3 2.7A10 10 0 1 0 12 2Z",
  },
} as const;

const SOCIAL_ORDER = [
  "instagram",
  "telegram",
  "rubika",
  "bale",
  "eitaa",
  "pinterest",
] as const;

export function SiteFooter({
  settings,
  categories = [],
  locale = "fa",
}: {
  settings: SiteSettings;
  categories?: string[];
  locale?: Locale;
}) {
  const socials = SOCIAL_ORDER.map((key) => ({
    key,
    href: settings[key].trim(),
    label: t(locale, `social.${key}`),
    path: SOCIAL_ICONS[key].path,
  })).filter((social) => social.href.length > 0);

  const contacts = parseContacts(settings.contacts);
  const emails = parseEmails(settings.emails);


  return (
    <footer className="relative mt-24 overflow-hidden bg-plum-night text-cream/80">
      <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-lilac/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-mint/10 blur-3xl" />

      <div className="wrap relative py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link href={localePath(locale, "/")} className="flex items-center gap-3" aria-label="Dey2day">
              <img
                src="/brand/dey-logo-256.webp"
                alt={t(locale, "brand.logoAlt")}
                width={44}
                height={44}
                className="h-11 w-11 rounded-2xl object-cover shadow-[0_10px_24px_-14px_rgba(0,0,0,0.9)] ring-1 ring-cream/15"
              />
              <span className="leading-none">
                <BrandWordmark className="font-display text-[1.45rem] tracking-tight text-cream" />
                <span className="mt-1.5 block text-[0.6rem] tracking-[0.34em] text-cream/50">
                  {settings.brandName}
                </span>
              </span>
            </Link>
            <p className="mt-6 max-w-sm text-sm leading-8 whitespace-pre-line text-cream/60">
              {settings.aboutShort}
            </p>

            {socials.length > 0 && (
              <div className="mt-7 flex items-center gap-3">
                {socials.map((social) => (
                  <a
                    key={social.key}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={social.label}
                    className="grid h-10 w-10 place-items-center rounded-full border border-cream/15 text-cream/70 transition hover:border-lilac/60 hover:bg-lilac/10 hover:text-lilac"
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d={social.path} />
                    </svg>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-cream">{t(locale, "footer.archiveTitle")}</h3>
            <ul className="mt-5 space-y-3 text-sm text-cream/60">
              <li>
                <Link href={localePath(locale, "/catalog")} className="transition hover:text-lilac">
                  {t(locale, "footer.allProducts")}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/journal")} className="transition hover:text-lilac">
                  {t(locale, "journal.title")}
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category}>
                  <Link
                    href={localePath(locale, `/catalog/${category}`)}
                    className="transition hover:text-lilac"
                  >
                    {categoryLabel(category, locale)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={localePath(locale, "/catalog?status=archived")} className="transition hover:text-lilac">
                  {t(locale, "footer.archivedRecipes")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-cream">{settings.brandName}</h3>
            <ul className="mt-5 space-y-4 text-sm text-cream/60">
              {settings.address && (
                <li className="flex items-start gap-3">
                  <span className="mt-1 text-lilac" aria-hidden="true">
                    ◇
                  </span>
                  <span className="whitespace-pre-line leading-7">{settings.address}</span>
                </li>
              )}
              {contacts
                .filter((contact) => contact.phone)
                .map((contact) => (
                <li key={contact.phone + contact.name}>
                  <span className="text-cream/80">{contact.name}</span>{" "}
                  <a href={telHref(contact.phone)} dir="ltr" className="transition hover:text-lilac">
                    {locale === "fa" ? faDigits(contact.phone) : contact.phone}
                  </a>
                </li>
              ))}
              {settings.hours && (
                <li className="flex items-start gap-3">
                  <span className="mt-1 text-lilac" aria-hidden="true">
                    ◷
                  </span>
                  <span className="leading-7">{settings.hours}</span>
                </li>
              )}
              {emails.map((email) => (
                <li key={email}>
                  <a
                    href={`mailto:${email}`}
                    dir="ltr"
                    className="block text-start transition hover:text-lilac"
                  >
                    {email}
                  </a>
                </li>
              ))}
              <li>
                <Link href={localePath(locale, "/about")} className="transition hover:text-lilac">
                  {t(locale, "nav.about")}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/faq")} className="transition hover:text-lilac">
                  {t(locale, "faq.title")}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/contact")} className="transition hover:text-lilac">
                  {t(locale, "contact.title")}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/privacy")} className="transition hover:text-lilac">
                  {t(locale, "footer.privacy")}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="inline-flex items-center gap-2 transition hover:text-lilac">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  {t(locale, "footer.admin")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-cream/10 pt-6 text-xs text-cream/40 sm:flex-row">
          <span>{t(locale, "footer.rights", { brand: settings.brandName })}</span>
          {settings.footerNote && (
            <span className="font-display italic text-cream/50">{settings.footerNote}</span>
          )}
        </div>
      </div>
    </footer>
  );
}
