import { telHref } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/site-settings";

/**
 * The showcase has no cart, so ordering happens in chat or on the phone.
 * This keeps that action reachable from every page.
 */
export function ContactCta({ settings, locale }: { settings: SiteSettings; locale: Locale }) {
  const whatsapp = settings.whatsapp.trim();
  const phone = settings.phone.trim();
  if (!whatsapp && !phone) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 z-30 flex flex-col items-end gap-2.5 end-4 print:hidden">
      {phone && (
        <a
          href={telHref(phone)}
          aria-label={t(locale, "contact.call")}
          title={t(locale, "contact.call")}
          className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-plum/15 bg-white/90 text-plum-deep shadow-[0_12px_28px_-14px_rgba(74,18,70,0.6)] backdrop-blur transition hover:bg-plum hover:text-white"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 3h3l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v3a3 3 0 0 1-3.2 3A16 16 0 0 1 4 6.2 3 3 0 0 1 7 3Z" />
          </svg>
        </a>
      )}

      {whatsapp && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer noopener"
          className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-plum px-4 py-3 text-[0.82rem] font-semibold text-cream shadow-[0_16px_34px_-16px_rgba(74,18,70,0.85)] transition hover:bg-plum-deep"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.1-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3.2-.5.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.2Z" />
          </svg>
          {t(locale, "contact.whatsapp")}
        </a>
      )}
    </div>
  );
}
