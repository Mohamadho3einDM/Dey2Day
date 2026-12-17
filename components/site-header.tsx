"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { localePath, splitLocalePath, t, type Locale } from "@/lib/i18n";
import { BrandWordmark } from "./brand-wordmark";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader({ brandName, locale }: { brandName: string; locale: Locale }) {
  const pathname = usePathname();
  const { path } = splitLocalePath(pathname);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navLinks = [
    { base: "/", href: localePath(locale, "/"), label: t(locale, "nav.home") },
    { base: "/catalog", href: localePath(locale, "/catalog"), label: t(locale, "nav.archive") },
    { base: "/journal", href: localePath(locale, "/journal"), label: t(locale, "journal.title") },
    { base: "/cookito", href: localePath(locale, "/cookito"), label: t(locale, "nav.cookito") },
    { base: "/#atelier", href: localePath(locale, "/#atelier"), label: t(locale, "nav.about") },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (base: string) => {
    if (base.includes("#")) return false;
    return base === "/" ? path === "/" : path.startsWith(base);
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled
          ? "border-plum/10 bg-cream/85 backdrop-blur-xl"
          : "border-transparent bg-cream/40 backdrop-blur-sm"
      }`}
    >
      <div className="wrap flex h-[78px] items-center justify-between gap-3">
        <Link href={localePath(locale, "/")} className="group flex items-center gap-3" aria-label={t(locale, "brand.homeAria")}>
          <img
            src="/brand/dey-logo-256.webp"
            alt={t(locale, "brand.logoAlt")}
            width={44}
            height={44}
            className="h-11 w-11 rounded-2xl object-cover shadow-[0_10px_24px_-14px_rgba(128,0,128,0.8)] ring-1 ring-plum/10 transition-transform duration-500 group-hover:-rotate-3"
          />
          <span className="leading-none">
            <BrandWordmark className="font-display text-[1.4rem] tracking-tight text-plum-deep" />
            <span className="mt-1.5 block text-[0.6rem] font-medium tracking-[0.34em] text-ink-soft/80">
              {brandName}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-9 md:flex" aria-label={t(locale, "nav.mainAria")}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`relative py-2 text-[0.9rem] font-medium transition-colors hover:text-plum $              {isActive(link.base) ? "text-plum" : "text-ink-soft"}`}
            >
              {link.label}
              <span
                className={`absolute inset-x-0 -bottom-0.5 h-px origin-right bg-plum transition-transform duration-300 $                {isActive(link.base) ? "scale-x-100" : "scale-x-0"}`}
              />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href={localePath(locale, "/catalog")} className="btn btn-primary btn-sm hidden sm:inline-flex">
            {t(locale, "nav.viewArchive")}
          </Link>
          <LocaleSwitcher locale={locale} />
          <ThemeToggle locale={locale} />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-full border border-plum/15 bg-white/70 text-plum-deep md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t(locale, "menu.close") : t(locale, "menu.open")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h10" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="border-t border-plum/10 bg-cream/95 px-5 pb-6 pt-3 backdrop-blur-xl md:hidden"
        >
          <nav className="flex flex-col" aria-label={t(locale, "nav.mobileAria")}>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border-b border-plum/5 py-3.5 text-[0.95rem] font-medium text-ink-soft last:border-0 hover:text-plum"
              >
                {link.label}
              </Link>
            ))}
            <Link href={localePath(locale, "/catalog")} className="btn btn-primary mt-4">
              {t(locale, "nav.viewArchive")}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
