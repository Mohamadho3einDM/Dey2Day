import { localePath, t, type Locale } from "@/lib/i18n";
import { parseContacts, parsePartyPacks, type SiteSettings } from "@/lib/site-settings";
import { PartyPackSlider } from "./party-pack-slider";
import { Reveal } from "./reveal";

/**
 * Party and event packs: the intro copy, a slider of the packs and, behind each
 * pack, the photo archive of that pack.
 */
export function PartyPacks({ settings, locale = "fa" }: { settings: SiteSettings; locale?: Locale }) {
  const packs = parsePartyPacks(settings.partyPacks);
  const firstContact = parseContacts(settings.contacts)[0];
  const orderHref =
    firstContact?.whatsapp ||
    (settings.email ? `mailto:${settings.email}` : localePath(locale, "/catalog"));

  return (
    <section id="packs" className="wrap scroll-mt-28 py-14 md:py-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[38px] border border-plum/10 bg-gradient-to-bl from-lilac-soft/80 via-white to-blush/25 p-6 md:p-11">
          <div className="pointer-events-none absolute -start-20 -top-24 h-64 w-64 rounded-full bg-blush/35 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 end-0 h-64 w-64 rounded-full bg-lilac/25 blur-3xl" />

          <div className="relative">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-xl">
                <p className="eyebrow">{t(locale, "packs.eyebrow")}</p>
                <h2 className="mt-4 text-[1.8rem] leading-[1.4] text-plum-deep md:text-[2.25rem]">
                  {settings.partyTitle}
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-8 text-ink-soft">{settings.partyIntro}</p>
            </div>

            <PartyPackSlider packs={packs} fallbackImage={settings.partyImage} locale={locale} />

            {settings.partyNote && (
              <p className="mt-6 flex items-start gap-2.5 text-[0.78rem] leading-6 text-ink-soft">
                <svg
                  className="mt-0.5 shrink-0 text-plum"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 11h16v9H4z" />
                  <path d="M2 7h20v4H2z" />
                  <path d="M12 7v13" />
                  <path d="M12 7c-1.6-2-3.2-3.6-4.8-2.4C5.8 5.8 7.6 7 12 7Z" />
                  <path d="M12 7c1.6-2 3.2-3.6 4.8-2.4C18.2 5.8 16.4 7 12 7Z" />
                </svg>
                {settings.partyNote}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={orderHref}
                target={firstContact?.whatsapp ? "_blank" : undefined}
                rel="noreferrer"
                className="btn btn-primary"
              >
                {t(locale, "packs.order")}
              </a>
              <a href={localePath(locale, "/catalog")} className="btn btn-ghost">
                {t(locale, "packs.browse")}
              </a>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
