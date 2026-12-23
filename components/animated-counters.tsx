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
  label,
  value,
  locale,
  active,
  delay,
}: {
  label: string;
  value: number;
  locale: Locale;
  active: boolean;
  delay: number;
}) {
  const display = useCountUp(value, active, 1500 + delay * 2);

  return (
    <div
      className="relative flex flex-col items-center gap-1.5 px-3 py-1 text-center transition-all duration-700 ease-out"
      style={{
        transitionDelay: `${delay}ms`,
        opacity: active ? 1 : 0,
        transform: active ? "translateY(0)" : "translateY(14px)",
      }}
    >
      <span className="text-[0.68rem] leading-5 text-cream/60">{label}</span>
      <span className="font-display text-[1.55rem] leading-none tracking-[-0.01em] text-cream md:text-[1.75rem]">
        <span suppressHydrationWarning>{formatNumber(display, locale)}</span>
      </span>
      <span
        className="mt-1 h-px w-8 bg-gradient-to-r from-transparent via-lilac/70 to-transparent transition-transform duration-1000 ease-out"
        style={{
          transform: active ? "scaleX(1)" : "scaleX(0)",
          transitionDelay: `${delay + 200}ms`,
        }}
        aria-hidden="true"
      />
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
    <div
      ref={ref}
      className="relative mt-9 max-w-md overflow-hidden rounded-2xl bg-plum-night px-2 py-4 text-cream shadow-[0_18px_40px_-30px_rgba(44,10,42,0.7)]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(45% 80% at 15% 10%, rgba(192,132,252,0.22), transparent 70%), radial-gradient(40% 70% at 85% 95%, rgba(167,243,208,0.12), transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div className="relative grid grid-cols-3 divide-x divide-cream/10 rtl:divide-x-reverse">
        {items.map((item, index) => (
          <Stat
            key={item.label}
            label={item.label}
            value={item.value}
            locale={locale}
            active={active}
            delay={index * 120}
          />
        ))}
      </div>
    </div>
  );
}
