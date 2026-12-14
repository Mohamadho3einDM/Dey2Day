"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { faDigits, telHref } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import { parseContacts, type SiteContact } from "@/lib/site-settings";

const WHATSAPP_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.1-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.5c.1-.2.1-.3.2-.5.1-.2 0-.4-.1-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.5.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.4-.2Z" />
  </svg>
);

const PHONE_ICON = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 3h3l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v3a3 3 0 0 1-3.2 3A16 16 0 0 1 4 6.2 3 3 0 0 1 7 3Z" />
  </svg>
);

/**
 * Order/call buttons pinned to the bottom corner. Each button opens a small
 * menu with the two contact people, so the visitor picks the number.
 */
export function ContactCta({ locale, contacts }: { locale: Locale; contacts: SiteContact[] }) {
  const [openMenu, setOpenMenu] = useState<"whatsapp" | "phone" | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const whatsappButtonRef = useRef<HTMLButtonElement | null>(null);
  const phoneButtonRef = useRef<HTMLButtonElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const placeMenu = (button: HTMLButtonElement | null) => {
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const width = 248;
    setMenuPos({
      top: rect.top - 10,
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      width,
    });
  };

  useEffect(() => {
    if (!openMenu) return;
    placeMenu(openMenu === "whatsapp" ? whatsappButtonRef.current : phoneButtonRef.current);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && rootRef.current && !rootRef.current.contains(target) && !(target.closest("[data-contact-menu]"))) {
        setOpenMenu(null);
      }
    };
    const onResize = () => placeMenu(openMenu === "whatsapp" ? whatsappButtonRef.current : phoneButtonRef.current);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize);
    };
  }, [openMenu]);

  return (
    <div ref={rootRef} className="pointer-events-none fixed bottom-4 z-30 flex flex-col items-end gap-2.5 end-4 print:hidden">
      <button
        ref={phoneButtonRef}
        type="button"
        onClick={() => setOpenMenu(openMenu === "phone" ? null : "phone")}
        aria-label={t(locale, "contact.call")}
        title={t(locale, "contact.call")}
        aria-expanded={openMenu === "phone"}
        className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-plum/15 bg-white/90 text-plum-deep shadow-[0_12px_28px_-14px_rgba(74,18,70,0.6)] backdrop-blur transition hover:bg-plum hover:text-white"
      >
        {PHONE_ICON}
      </button>

      <button
        ref={whatsappButtonRef}
        type="button"
        onClick={() => setOpenMenu(openMenu === "whatsapp" ? null : "whatsapp")}
        aria-label={t(locale, "contact.whatsapp")}
        aria-expanded={openMenu === "whatsapp"}
        className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-plum px-4 py-3 text-[0.82rem] font-semibold text-cream shadow-[0_16px_34px_-16px_rgba(74,18,70,0.85)] transition hover:bg-plum-deep"
      >
        {WHATSAPP_ICON}
        {t(locale, "contact.whatsapp")}
      </button>

      {openMenu && menuPos &&
        createPortal(
          <div
            data-contact-menu
            role="menu"
            aria-label={t(locale, "contact.choose")}
            className="fixed z-[9999] rounded-2xl border border-plum/15 bg-white p-1.5 shadow-[0_24px_60px_-24px_rgba(74,18,70,0.65)]"
            style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width, transform: "translateY(-100%)" }}
            dir={locale === "en" ? "ltr" : "rtl"}
          >
            <p className="px-3 pb-1 pt-2 text-[0.68rem] font-medium text-ink-soft">{t(locale, "contact.choose")}</p>
            {contacts
              .filter((contact) => (openMenu === "whatsapp" ? contact.whatsapp : contact.phone))
              .map((contact) => (
              <a
                key={contact.phone + contact.name}
                href={openMenu === "whatsapp" ? contact.whatsapp : telHref(contact.phone)}
                target={openMenu === "whatsapp" ? "_blank" : undefined}
                rel={openMenu === "whatsapp" ? "noreferrer noopener" : undefined}
                role="menuitem"
                onClick={() => setOpenMenu(null)}
                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[0.82rem] text-ink transition hover:bg-plum/8 hover:text-plum-deep"
              >
                <span className="font-medium">{contact.name}</span>
                <span dir="ltr" className="text-ink-soft">{locale === "fa" ? faDigits(contact.phone) : contact.phone}</span>
              </a>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
