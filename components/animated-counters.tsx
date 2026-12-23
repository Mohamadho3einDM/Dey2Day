"use client";

import { useEffect, useRef, useState } from "react";
import { type Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";

interface AnimatedCountersProps {
  locale: Locale;
  total: number;
  categories: number;
  archived: number;
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || active) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(true);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);

  return { ref, active };
}

function useCountUp(target: number, active: boolean, duration: number) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // easeOutExpo for a fast start and a soft landing
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, duration, target]);

  return value;
}

function Stat({
  index,
  label,
  value,
  locale,
  active,
  delay,
}: {
  index: number;
  label: string;
  value: number;
  locale: Locale;
  active: boolean;
  delay: number;
}) {
  const display = useCountUp(value, active, 1800 + index * 220);

  return (
    <div
      className="relative flex flex-col items-start gap-4 border-t border-cream/10 pt-7 transition-all duration-700 ease-out md:border-t-0 md:border-s md:border-cream/10 md:ps-8 md:pt-0"
      style={{
        transitionDelay: `${delay}ms`,
        opacity: active ? 1 : 0,
        transform: active ? "translateY(0)" : "translateY(22px)",
      }}
    >
      <span className="font-display text-xs italic tracking-[0.3em] text-lilac/70" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>

      <p className="font-display text-[clamp(3.4rem,8vw,5.6rem)] leading-[0.85] tracking-[-0.02em] text-cream">
        <span suppressHydrationWarning>{formatNumber(display, locale)}</span>
      </p>

      <div className="flex w-full items-center gap-3">
        <span
          className="h-px origin-left bg-gradient-to-r from-lilac via-blush/70 to-transparent transition-transform duration-[1400ms] ease-out"
          style={{
            width: "100%",
            transform: active ? "scaleX(1)" : "scaleX(0)",
            transitionDelay: `${delay + 250}ms`,
            transformOrigin: locale === "en" ? "left" : "right",
          }}
          aria-hidden="true"
        />
      </div>

      <p className="text-sm leading-7 text-cream/60">{label}</p>
    </div>
  );
}

export function AnimatedCounters({
  locale,
  total,
  categories,
  archived,
}: AnimatedCountersProps) {
  const { ref, active } = useInView<HTMLDivElement>();

  const items = [
    { label: t(locale, "home.statRecipes"), value: total },
    { label: t(locale, "home.statCategories"), value: categories },
    { label: t(locale, "home.statArchived"), value: archived },
  ];

  return (
    <section className="wrap py-16 md:py-24">
      <div
        ref={ref}
        className="relative overflow-hidden rounded-[40px] bg-plum-night px-7 py-12 text-cream md:px-14 md:py-16"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(45% 65% at 12% 15%, rgba(192,132,252,0.22), transparent 70%), radial-gradient(40% 55% at 88% 90%, rgba(167,243,208,0.12), transparent 70%)",
          }}
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-10 end-4 select-none font-display text-[11rem] italic leading-none text-cream/[0.045] md:-bottom-16 md:text-[20rem]"
          aria-hidden="true"
        >
          Dey
        </span>

        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-display text-sm italic tracking-[0.24em] text-lilac/80">
              {t(locale, "home.countersEyebrow")}
            </p>
            <h2 className="mt-4 text-[1.9rem] leading-tight text-cream md:text-[2.5rem]">
              {t(locale, "home.countersTitle")}
            </h2>
          </div>
          <span className="hidden h-16 w-px bg-cream/15 md:block" aria-hidden="true" />
        </div>

        <div className="relative mt-12 grid gap-8 md:mt-16 md:grid-cols-3 md:gap-0">
          {items.map((item, index) => (
            <Stat
              key={item.label}
              index={index}
              label={item.label}
              value={item.value}
              locale={locale}
              active={active}
              delay={index * 140}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
