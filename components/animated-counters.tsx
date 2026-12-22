"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/reveal";
import { type Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";

interface AnimatedCountersProps {
  locale: Locale;
  total: number;
  categories: number;
  archived: number;
}

function Counter({ value, locale }: { value: number; locale: Locale }) {
  const [display, setDisplay] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !started.current) {
            started.current = true;
            const duration = 1500;
            const start = performance.now();
            setDisplay(0);
            const tick = (now: number) => {
              const progress = Math.min(1, (now - start) / duration);
              const eased = 1 - Math.pow(1 - progress, 3);
              setDisplay(Math.round(value * eased));
              if (progress < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref} suppressHydrationWarning>
      {formatNumber(display, locale)}
    </span>
  );
}

export function AnimatedCounters({
  locale,
  total,
  categories,
  archived,
}: AnimatedCountersProps) {
  const items = [
    { label: t(locale, "home.statRecipes"), value: total },
    { label: t(locale, "home.statCategories"), value: categories },
    { label: t(locale, "home.statArchived"), value: archived },
  ];

  return (
    <section className="wrap py-14 md:py-20">
      <Reveal>
        <div className="text-center">
          <p className="eyebrow">{t(locale, "home.countersEyebrow")}</p>
          <h2 className="mt-4 text-[1.8rem] leading-tight text-plum-deep md:text-[2.2rem]">
            {t(locale, "home.countersTitle")}
          </h2>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {items.map((item, index) => (
          <Reveal key={item.label} delay={index * 100}>
            <div className="relative overflow-hidden rounded-3xl border border-plum/10 bg-white/70 p-6 text-center shadow-[0_20px_45px_-38px_rgba(74,18,70,0.45)]">
              <p className="font-display text-[2.6rem] leading-none text-plum-deep">
                <Counter value={item.value} locale={locale} />
              </p>
              <p className="mt-3 text-sm text-ink-soft">{item.label}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}