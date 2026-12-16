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
