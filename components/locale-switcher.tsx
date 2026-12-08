"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { LOCALES, LOCALE_COOKIE, LOCALE_META, t, type Locale } from "@/lib/i18n";

/**
 * One-click language switch. The choice is stored in a cookie so the server
 * renders the next page (and every later visit) in that language.
 */
export function LocaleSwitcher({
  locale,
  className = "",
}: {
  locale: Locale;
  className?: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(locale);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setCurrent(locale);
  }, [locale]);

  const change = (next: Locale) => {
    if (next === current) return;

    const meta = LOCALE_META[next];
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // Flip direction straight away so the page does not jump after the refresh.
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
    setCurrent(next);
    startTransition(() => router.refresh());
  };

  return (
    <div
      role="group"
      aria-label={t(locale, "lang.aria")}
      dir="ltr"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-plum/15 bg-white/70 p-1 ${className}`}
    >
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
            className={`rounded-full px-2 py-1 text-[0.66rem] font-semibold tracking-wide transition ${
              active
                ? "bg-plum text-white shadow-[0_8px_18px_-14px_rgba(128,0,128,0.9)]"
                : "text-ink-soft hover:text-plum"
            } ${pending ? "cursor-progress" : ""}`}
          >
            {LOCALE_META[item].short}
          </button>
        );
      })}
    </div>
  );
}
