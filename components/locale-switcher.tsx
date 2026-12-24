"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LOCALES,
  LOCALE_META,
  localePath,
  splitLocalePath,
  t,
  type Locale,
} from "@/lib/i18n";

const SCENE_TONE: Record<Locale, string> = {
  fa: "bg-gradient-to-b from-lilac-soft via-blush to-[#ffe4d1]",
  en: "bg-gradient-to-b from-[#e0f2ff] via-lilac-soft to-mint/70",
  ar: "bg-gradient-to-b from-[#1c0a28] via-plum-night to-[#4a1246]",
};

const INACTIVE_TONE: Record<Locale, string> = {
  fa: "text-plum-deep/65 hover:text-plum-deep",
  en: "text-plum-deep/65 hover:text-plum-deep",
  ar: "text-cream/80 hover:text-white",
};

/** Small SVG scenes that tell each language apart at a glance. */
function LocaleScene({ locale }: { locale: Locale }) {
  if (locale === "fa") {
    return (
      <svg viewBox="0 0 92 36" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <circle cx="76" cy="9" r="4.5" fill="#fff" opacity="0.65" />
        <path d="M56 19c1.4-2.2 4.6-2.4 6.2-.2 2.1-.4 3.8 1 3.8 2.9H52c0-1.5 1.6-2.7 4-2.7Z" fill="#fffdfa" opacity="0.9" />
        <path d="M36 31V22c0-4.5 4.5-8 10-10 5.5 2 10 5.5 10 10v9Z" fill="#800080" opacity="0.35" />
        <path d="M44 31v-4.5c0-1.8 2.4-1.8 2.4 0V31Z" fill="#fffdfa" opacity="0.65" />
        <path d="M46 12V8" stroke="#800080" strokeWidth="1.2" opacity="0.45" />
        <path d="M62 31V19h2.4v12Z" fill="#800080" opacity="0.3" />
        <circle cx="63.2" cy="17.5" r="1.8" fill="#800080" opacity="0.35" />
        <path d="M0 31c12-6 24-6 36-1 10 4 22 4 34-1 8-3 15-3 22 0v7H0Z" fill="#a7f3d0" opacity="0.7" />
      </svg>
    );
  }
  if (locale === "en") {
    return (
      <svg viewBox="0 0 92 36" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <circle cx="14" cy="9" r="4.5" fill="#fff" opacity="0.7" />
        <path d="M20 17c1.6-2.4 5-2.6 6.8-.2 2.3-.4 4.2 1.1 4.2 3.2H16c0-1.7 1.7-3 4-3Z" fill="#fffdfa" opacity="0.9" />
        <path d="M66 31V16l5-5 5 5v15Z" fill="#4a1246" opacity="0.38" />
        <path d="M71 11V6" stroke="#4a1246" strokeWidth="1.2" opacity="0.45" />
        <circle cx="71" cy="17" r="2" fill="#fffdfa" opacity="0.85" />
        <path d="M0 32c12-7 26-7 38-1 10 5 22 4 34-1 8-3 15-3 20-1v7H0Z" fill="#a7f3d0" opacity="0.85" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 92 36" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
      <g fill="#f3e8ff">
        <circle cx="10" cy="9" r="1" />
        <circle cx="21" cy="15" r="0.7" opacity="0.85" />
        <circle cx="33" cy="6" r="0.9" />
        <circle cx="49" cy="12" r="0.7" opacity="0.85" />
        <circle cx="55" cy="19" r="0.6" opacity="0.75" />
        <circle cx="17" cy="20" r="0.6" opacity="0.7" />
      </g>
      <path
        d="M20.5 14.2A8.4 8.4 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"
        transform="translate(24 1) scale(0.72)"
        fill="#f8d477"
      />
      <path d="M0 29c12-5 24-5 34 0 10 4 22 4 32-1 8-4 18-4 26 1v7H0Z" fill="#efe6da" opacity="0.75" />
      <path d="M0 34c14-5 28-5 40-1 12 3 26 3 40-2 4-1 8-2 12-2v7H0Z" fill="#fbcfE8" opacity="0.55" />
    </svg>
  );
}

/**
 * One-click language switch. Each language has its own URL (`/` for Persian,
 * `/en/...`, `/ar/...`), so switching navigates to the same page in the
 * chosen language and keeps the query string.
 */
export function LocaleSwitcher({
  locale,
  className = "",
}: {
  locale: Locale;
  className?: string;
}) {
  const pathname = usePathname();
  const [current, setCurrent] = useState(locale);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setCurrent(locale);
  }, [locale]);

  const change = (next: Locale) => {
    if (next === current) return;

    setCurrent(next);
    setPending(true);
    const { path } = splitLocalePath(pathname);
    const search = window.location.search;
    const hash = window.location.hash;
    // A full navigation makes the server render the page in the new language,
    // instead of relying on a client-side transition that may not re-render.
    window.location.assign(`${localePath(next, path)}${search}${hash}`);
  };

  const index = Math.max(0, LOCALES.indexOf(current));

  return (
    <div
      role="group"
      aria-label={t(locale, "lang.aria")}
      dir="ltr"
      className={`relative inline-flex h-9 shrink-0 items-center overflow-hidden rounded-full border border-plum/15 bg-gradient-to-b from-lilac-soft via-blush to-[#ffe4d1] p-1 shadow-[inset_0_2px_6px_rgba(74,18,70,0.18)] transition-shadow duration-500 hover:shadow-[inset_0_2px_6px_rgba(74,18,70,0.18),0_0_16px_-4px_rgba(128,0,128,0.55)] dark:border-lilac/30 dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.55),0_0_18px_-4px_rgba(192,132,252,0.7)] ${className}`}
    >
      {/* Scene of the active language, cross-fading under the labels */}
      {LOCALES.map((item) => (
        <span
          key={item}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${SCENE_TONE[item]} ${
            item === current ? "opacity-100" : "opacity-0"
          }`}
        >
          <LocaleScene locale={item} />
        </span>
      ))}

      {/* Glass knob that slides to the active language */}
      <span
        aria-hidden="true"
        style={{ left: `calc(0.25rem + ${index * 1.75}rem)` }}
        className="pointer-events-none absolute top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-gradient-to-b from-white via-lilac-soft to-lilac/60 shadow-[0_2px_6px_rgba(74,18,70,0.35)] transition-[left] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:border-lilac/40 dark:from-[#3a1a4a] dark:via-[#1d1029] dark:to-[#0f0a17] dark:shadow-[0_0_14px_rgba(192,132,252,0.6)]"
      >
        <span className="text-[0.6rem] font-bold tracking-wide text-plum-deep dark:text-lilac-soft">
          {LOCALE_META[current].short}
        </span>
      </span>

      {LOCALES.map((item) => {
        const active = item === current;
        return (
          <button
            key={item}
            type="button"
            lang={LOCALE_META[item].htmlLang}
            onClick={() => change(item)}
            aria-pressed={active}
            title={LOCALE_META[item].label}
            aria-label={LOCALE_META[item].label}
            className={`relative z-20 grid h-7 w-7 place-items-center rounded-full text-[0.6rem] font-semibold tracking-wide transition-colors duration-300 ${
              active ? "text-plum-deep dark:text-lilac-soft" : INACTIVE_TONE[current]
            } ${pending ? "cursor-progress" : ""}`}
          >
            {LOCALE_META[item].short}
          </button>
        );
      })}
    </div>
  );
}
