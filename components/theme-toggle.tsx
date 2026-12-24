"use client";

import { t, type Locale } from "@/lib/i18n";

const STORAGE_KEY = "dey-theme";

/**
 * Pill switch that flips the `dark` class on <html>. The day/night scenes and
 * the sliding knob swap purely in CSS, so the server HTML stays the same.
 */
export function ThemeToggle({ locale = "fa" }: { locale?: Locale }) {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.classList.contains("dark") ? "light" : "dark";
    root.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — the in-memory toggle still works */
    }
  };

  const label = t(locale, "theme.toggle");

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="group relative inline-flex h-9 w-[68px] shrink-0 cursor-pointer items-center overflow-hidden rounded-full border border-plum/15 bg-gradient-to-b from-lilac-soft via-blush to-[#ffe4d1] p-1 shadow-[inset_0_2px_6px_rgba(74,18,70,0.18)] transition-shadow duration-500 hover:shadow-[inset_0_2px_6px_rgba(74,18,70,0.18),0_0_16px_-4px_rgba(128,0,128,0.55)] dark:border-lilac/30 dark:from-[#241a2e] dark:via-[#2c0a2a] dark:to-[#4a1246] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.55),0_0_18px_-4px_rgba(192,132,252,0.7)]"
    >
      {/* Day scene: soft hills, a cloud and a hazy sun */}
      <svg
        aria-hidden="true"
        viewBox="0 0 68 36"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full dark:hidden"
      >
        <circle cx="48" cy="8" r="5.5" fill="#fff" opacity="0.5" />
        <path d="M32 28c9-5 20-5 28-1 4 2 6 5 6 8H22c0-3 4-5.5 10-7Z" fill="#a7f3d0" opacity="0.75" />
        <path d="M0 32c8-4 18-4 26-1v5H0Z" fill="#c084fc" opacity="0.35" />
        <path d="M50 17c1.4-2.2 4.6-2.4 6.2-.2 2.1-.4 3.8 1 3.8 2.9H46c0-1.5 1.6-2.7 4-2.7Z" fill="#fffdfa" opacity="0.9" />
      </svg>

      {/* Night scene: stars, a quiet skyline with lit windows */}
      <svg
        aria-hidden="true"
        viewBox="0 0 68 36"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 hidden h-full w-full dark:block"
      >
        <g fill="#f3e8ff">
          <circle cx="12" cy="8" r="1" opacity="0.9" />
          <circle cx="24" cy="14" r="0.8" opacity="0.7" />
          <circle cx="36" cy="7" r="1" opacity="0.85" />
          <circle cx="46" cy="13" r="0.7" opacity="0.6" />
          <circle cx="30" cy="20" r="0.6" opacity="0.5" />
          <circle cx="52" cy="6" r="0.8" opacity="0.75" />
        </g>
        <path
          d="M18 24c2-3 6-5 11-5 4 0 7 1 10 3l4-5 2 7 5-3v15H14c0-4 1-8 4-12Z"
          fill="#170c22"
          opacity="0.88"
        />
        <g fill="#fcd34d" opacity="0.9">
          <rect x="26" y="23" width="2" height="2.4" rx="0.4" />
          <rect x="33" y="21" width="2" height="2.4" rx="0.4" />
          <rect x="40" y="25" width="2" height="2.4" rx="0.4" />
        </g>
      </svg>

      {/* Sliding knob: sun in light mode, crescent moon in dark mode */}
      <span
        aria-hidden="true"
        className="absolute start-1 top-1/2 z-10 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-gradient-to-b from-white via-lilac-soft to-lilac/60 shadow-[0_2px_6px_rgba(74,18,70,0.35)] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:scale-95 dark:start-auto dark:end-1 dark:border-lilac/40 dark:from-[#3a1a4a] dark:via-[#1d1029] dark:to-[#0f0a17] dark:shadow-[0_0_14px_rgba(192,132,252,0.6)]"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-[18px] w-[18px] dark:hidden"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4.2" fill="#f8c26a" />
          <g stroke="#e09a2f" strokeWidth="1.7" strokeLinecap="round">
            <path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.8 5.8l1.5 1.5M16.7 16.7l1.5 1.5M5.8 18.2l1.5-1.5M16.7 7.3l1.5-1.5" />
          </g>
        </svg>
        <svg
          viewBox="0 0 24 24"
          className="hidden h-[18px] w-[18px] dark:block"
          aria-hidden="true"
        >
          <path d="M20.5 14.2A8.4 8.4 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" fill="#e9d5ff" />
          <circle cx="17.5" cy="6" r="1" fill="#f3e8ff" />
        </svg>
      </span>
    </button>
  );
}
