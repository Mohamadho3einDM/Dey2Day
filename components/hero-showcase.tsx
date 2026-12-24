"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import type { HeroSlide } from "@/lib/site-settings";

/**
 * The arched hero frame. With more than one image it cross-fades slowly, so the
 * 3D turn of the frame stays calm. Dots let visitors pick an image themselves.
 */
export function HeroShowcase({ slides, locale = "fa" }: { slides: HeroSlide[]; locale?: Locale }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    setIndex(0);
  }, [count]);

  useEffect(() => {
    if (count <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [count, index]);

  const active = slides[Math.min(index, count - 1)] ?? slides[0];

  return (
    <div className="hero-stage relative mx-auto w-full max-w-[420px] md:mx-0">
      <div className="hero-turn">
        <div className="absolute -inset-3 arch border border-plum/12" aria-hidden="true" />
        <div className="arch hero-frame relative aspect-4/5 overflow-hidden border border-white/70 bg-lilac-soft">
          {slides.map((slide, slideIndex) => (
            <Image
              key={`${slideIndex}-${slide.url}`}
              src={slide.url}
              alt={slide.title || t(locale, "hero.alt")}
              fill
              sizes="(max-width: 768px) 100vw, 420px"
              priority={slideIndex === 0}
              fetchPriority={slideIndex === 0 ? "high" : undefined}
              className={`absolute inset-0 object-cover transition-opacity duration-[1400ms] ease-out ${
                slideIndex === index ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
          <span className="hero-sheen" aria-hidden="true" />
        </div>
      </div>

      {active?.title && (
        <div className="absolute -bottom-5 start-1 rounded-2xl border border-white/70 bg-white/90 px-4 py-3 shadow-[0_18px_40px_-28px_rgba(74,18,70,0.6)] backdrop-blur sm:start-4">
          <p className="text-[0.62rem] tracking-[0.24em] text-plum/70">{t(locale, "hero.signature")}</p>
          <p className="mt-1 text-sm font-semibold text-ink">{active.title}</p>
          {active.subtitle && (
            <p className="mt-0.5 text-[0.7rem] text-ink-soft">{active.subtitle}</p>
          )}
        </div>
      )}

      {count > 1 && (
        <div
          className="absolute -bottom-4 end-0 flex items-center gap-1.5 rounded-full border border-white/70 bg-white/85 px-2.5 py-2 shadow-[0_14px_30px_-22px_rgba(74,18,70,0.6)] backdrop-blur"
          role="group"
          aria-label={t(locale, "hero.frames")}
        >
          {slides.map((slide, slideIndex) => (
            <button
              key={`dot-${slideIndex}`}
              type="button"
              onClick={() => setIndex(slideIndex)}
              aria-label={t(locale, "hero.showImage", { n: slideIndex + 1 })}
              aria-current={slideIndex === index}
              className={`h-2 rounded-full transition-all duration-300 ${
                slideIndex === index
                  ? "w-6 bg-plum"
                  : "w-2 bg-plum/25 hover:bg-plum/50"
              }`}
            />
          ))}
        </div>
      )}

      <span className="absolute -top-2 end-3 grid h-16 w-16 place-items-center rounded-full border border-white/70 bg-mint/80 text-center text-[0.6rem] font-semibold leading-4 text-plum-deep shadow-sm backdrop-blur">
        {t(locale, "hero.freshTop")}
        <br />
        {t(locale, "hero.freshBottom")}
      </span>
    </div>
  );
}
