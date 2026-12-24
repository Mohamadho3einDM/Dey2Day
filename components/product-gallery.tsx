"use client";

import { useEffect, useState } from "react";
import { Tilt } from "@/components/tilt";
import { formatNumber } from "@/lib/format";
import Image from "next/image";
import { t, type Locale } from "@/lib/i18n";
import { getVideoEmbed } from "@/lib/media";
import type { MediaItem } from "@/lib/types";

interface ProductGalleryProps {
  items: MediaItem[];
  title: string;
  locale?: Locale;
}

export function ProductGallery({ items, title, locale = "fa" }: ProductGalleryProps) {
  const [index, setIndex] = useState(0);
  const safeIndex = Math.min(index, Math.max(items.length - 1, 0));
  const current = items[safeIndex];

  const go = (next: number) => {
    if (items.length < 2) return;
    setIndex((next + items.length) % items.length);
  };

  useEffect(() => {
    if (items.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") go(safeIndex + 1);
      if (event.key === "ArrowRight") go(safeIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [safeIndex, items.length]);

  if (!current) {
    return (
      <div className="aspect-4/3 w-full overflow-hidden rounded-[32px] border border-plum/10 bg-gradient-to-br from-lilac-soft via-blush/50 to-mint/40">
        <div className="grid h-full place-items-center font-display text-5xl text-plum/25">Dey</div>
      </div>
    );
  }

  const embed = current.type === "video" ? getVideoEmbed(current.url) : null;

  return (
    <div>
      <div className="relative mx-auto max-w-md overflow-hidden rounded-[32px] border border-plum/10 bg-plum-night shadow-[var(--shadow-soft)]">
        {embed ? (
          <div className="aspect-video w-full bg-plum-night">
            {embed.kind === "iframe" && (
              <iframe
                sandbox="allow-scripts allow-same-origin allow-presentation"
                src={embed.src}
                title={t(locale, "gallery.video", { title })}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
            {embed.kind === "file" && (
              <video src={embed.src} controls playsInline className="h-full w-full bg-black object-contain" />
            )}
            {embed.kind === "link" && (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-cream/70">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m10 8 6 4-6 4V8Z" fill="currentColor" stroke="none" />
                </svg>
                <a
                  href={embed.src}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-sm text-lilac underline underline-offset-4"
                >
                  {t(locale, "gallery.watchSource")}
                </a>
              </div>
            )}
          </div>
        ) : (
          <Tilt className="block w-full rounded-[32px]" max={7} scale={1.01}>
            <Image
              src={current.url}
              alt={t(locale, "gallery.imageAlt", { title, n: safeIndex + 1 })}
              width={0}
              height={0}
              sizes="(max-width: 768px) 100vw, 60vw"
              priority={safeIndex === 0}
              fetchPriority={safeIndex === 0 ? "high" : undefined}
              style={{ width: "100%", height: "auto" }}
              className="block rounded-[32px]"
            />
          </Tilt>
        )}

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(safeIndex - 1)}
              aria-label={t(locale, "gallery.prev")}
              className="absolute end-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-plum-deep"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(safeIndex + 1)}
              aria-label={t(locale, "gallery.next")}
              className="absolute start-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-plum-deep"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <span className="absolute bottom-4 start-4 rounded-full bg-black/35 px-3 py-1 text-[0.7rem] text-white backdrop-blur">
              {formatNumber(safeIndex + 1, locale)} / {formatNumber(items.length, locale)}
            </span>
          </>
        )}
      </div>

      {items.length > 1 && (
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
          {items.map((item, itemIndex) => {
            const active = itemIndex === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(itemIndex)}
                aria-label={t(locale, "gallery.media", { n: itemIndex + 1 })}
                aria-current={active}
                className={`relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                  active ? "border-plum opacity-100" : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                {item.type === "image" ? (
                  <Image src={item.url} alt={t(locale, "gallery.imageAlt", { title, n: itemIndex + 1 })} fill sizes="96px" className="object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center bg-plum-night text-cream">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
