"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatNumber } from "@/lib/format";
import Image from "next/image";
import { t, type Locale } from "@/lib/i18n";
import type { PartyPack } from "@/lib/site-settings";

interface PartyPackSliderProps {
  packs: PartyPack[];
  /** Cover used for a pack that has no photos of its own yet. */
  fallbackImage: string;
  locale?: Locale;
}

/**
 * The packs slide sideways: one card at a time with a peek of the next one,
 * arrows and dots for mouse users, native swiping on touch. Opening a card
 * brings up that pack's whole photo archive.
 */
export function PartyPackSlider({ packs, fallbackImage, locale = "fa" }: PartyPackSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [openPack, setOpenPack] = useState<number | null>(null);
  const count = packs.length;

  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return;
      const target = ((next % count) + count) % count;
      setIndex(target);
      cardsRef.current[target]?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    },
    [count],
  );

  // Keep the dots in step when the track is swiped by hand.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let frame = 0;
    const measure = () => {
      const trackRect = track.getBoundingClientRect();
      const center = trackRect.left + trackRect.width / 2;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;

      cardsRef.current.forEach((card, cardIndex) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = cardIndex;
        }
      });

      setIndex(best);
    };

    const onScroll = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [count]);

  const closeArchive = useCallback(() => setOpenPack(null), []);
  const active = openPack === null ? null : (packs[openPack] ?? null);

  if (count === 0) return null;

  return (
    <div className="mt-7">
      <div
        ref={trackRef}
        role="group"
        aria-label={t(locale, "packs.slider")}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2"
      >
        {packs.map((pack, packIndex) => {
          const title = pack.title || t(locale, "packs.defaultTitle");
          const cover = pack.photos[0] ?? fallbackImage;
          const photoCount = Math.max(pack.photos.length, 1);

          return (
            <button
              key={`${pack.title}-${packIndex}`}
              ref={(node) => {
                cardsRef.current[packIndex] = node;
              }}
              type="button"
              onClick={() => setOpenPack(packIndex)}
              aria-label={t(locale, "packs.openArchive", { title })}
              className="group relative w-[86%] shrink-0 snap-center overflow-hidden rounded-[26px] border border-plum/10 bg-white/80 text-start transition duration-500 hover:-translate-y-1 hover:shadow-[0_28px_50px_-34px_rgba(74,18,70,0.55)] sm:w-[52%] lg:w-[32%]"
            >
              <div className="relative aspect-4/3 overflow-hidden bg-lilac-soft">
                <Image
                  src={cover}
                  alt={title}
                  fill
                  sizes="(max-width: 640px) 86vw, (max-width: 1024px) 52vw, 32vw"
                  priority={packIndex === 0}
                  fetchPriority={packIndex === 0 ? "high" : undefined}
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-plum-night/60 via-plum-night/5 to-transparent"
                  aria-hidden="true"
                />
                <span className="absolute top-3.5 start-3.5 rounded-full border border-white/50 bg-white/85 px-2.5 py-1 font-display text-[0.72rem] italic text-plum-deep backdrop-blur">
                  {formatNumber(packIndex + 1, locale)}
                </span>
                <span className="absolute bottom-3.5 end-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/50 bg-white/90 px-3 py-1 text-[0.65rem] font-medium text-plum-deep backdrop-blur">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="14" height="14" rx="2.5" />
                    <path d="M7 5V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-1" />
                    <path d="m6 15 3.2-3.4 2.6 2.6 1.9-1.9L17 16" />
                  </svg>
                  {t(locale, "packs.photoCount", {
                    n: formatNumber(photoCount, locale),
                  })}
                </span>
              </div>

              <div className="p-5">
                <h3 className="text-base font-semibold leading-7 text-plum-deep">{title}</h3>
                {pack.detail && (
                  <p className="mt-2 line-clamp-2 text-[0.78rem] leading-6 text-ink-soft">
                    {pack.detail}
                  </p>
                )}
                <span className="mt-4 inline-flex items-center gap-2 text-[0.72rem] font-medium text-plum">
                  {t(locale, "packs.archiveHint")}
                  <span className="grid h-6 w-6 place-items-center rounded-full border border-plum/20 transition group-hover:bg-plum group-hover:text-white">
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 12H5" />
                      <path d="m11 6-6 6 6 6" />
                    </svg>
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label={t(locale, "packs.prev")}
              className="grid h-9 w-9 place-items-center rounded-full border border-plum/15 bg-white/70 text-plum-deep transition hover:bg-plum hover:text-white"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="rtl:-scale-x-100"
                aria-hidden="true"
              >
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label={t(locale, "packs.next")}
              className="grid h-9 w-9 place-items-center rounded-full border border-plum/15 bg-white/70 text-plum-deep transition hover:bg-plum hover:text-white"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="rtl:-scale-x-100"
                aria-hidden="true"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {packs.map((pack, packIndex) => (
              <button
                key={`dot-${pack.title}-${packIndex}`}
                type="button"
                onClick={() => goTo(packIndex)}
                aria-label={t(locale, "packs.showPack", { n: packIndex + 1 })}
                aria-current={packIndex === index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  packIndex === index ? "w-6 bg-plum" : "w-2 bg-plum/25 hover:bg-plum/50"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {active && (
        <PackArchive
          key={openPack}
          pack={active}
          fallbackImage={fallbackImage}
          locale={locale}
          onClose={closeArchive}
        />
      )}
    </div>
  );
}

interface PackArchiveProps {
  pack: PartyPack;
  fallbackImage: string;
  locale: Locale;
  onClose: () => void;
}

/** The full photo archive of one pack, as a dialog over the page. */
function PackArchive({ pack, fallbackImage, locale, onClose }: PackArchiveProps) {
  const photos = pack.photos.length > 0 ? pack.photos : [fallbackImage];
  const [photoIndex, setPhotoIndex] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const title = pack.title || t(locale, "packs.defaultTitle");
  const current = photos[Math.min(photoIndex, photos.length - 1)];

  const step = useCallback(
    (direction: 1 | -1) => {
      setPhotoIndex((value) => (value + direction + photos.length) % photos.length);
    },
    [photos.length],
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        step(-1);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, step]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-plum-night/75 p-2 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pack-archive-title"
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-white/25 bg-cream shadow-[0_40px_90px_-40px_rgba(30,8,40,0.85)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-plum/10 px-5 py-4">
          <div>
            <p className="text-[0.6rem] tracking-[0.24em] text-plum/70">
              {t(locale, "packs.archiveEyebrow")}
            </p>
            <h3 id="pack-archive-title" className="mt-1.5 text-lg leading-7 text-plum-deep">
              {title}
            </h3>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t(locale, "packs.close")}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-plum/15 text-plum-deep transition hover:bg-plum hover:text-white"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-3 sm:px-5">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-plum-night">
            <Image
              key={current}
              src={current}
              alt={t(locale, "gallery.imageAlt", { title, n: photoIndex + 1 })}
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={t(locale, "gallery.prev")}
                  className="absolute end-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-plum-deep"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 6 6 6-6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={t(locale, "gallery.next")}
                  className="absolute start-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur transition hover:bg-white hover:text-plum-deep"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m15 6-6 6 6 6" />
                  </svg>
                </button>
                <span className="absolute bottom-3 start-3 rounded-full bg-black/35 px-3 py-1 text-[0.7rem] text-white backdrop-blur">
                  {formatNumber(photoIndex + 1, locale)} / {formatNumber(photos.length, locale)}
                </span>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo, photoIndexValue) => {
                const activePhoto = photoIndexValue === photoIndex;
                return (
                  <button
                    key={`${photoIndexValue}-${photo}`}
                    type="button"
                    onClick={() => setPhotoIndex(photoIndexValue)}
                    aria-label={t(locale, "gallery.media", { n: photoIndexValue + 1 })}
                    aria-current={activePhoto}
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      activePhoto
                        ? "border-plum opacity-100"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Image src={photo} alt={t(locale, "gallery.imageAlt", { title, n: photoIndexValue + 1 })} fill sizes="80px" className="object-cover" />
                  </button>
                );
              })}
            </div>
          )}

          {pack.detail && (
            <p className="mt-3 text-[0.8rem] leading-7 text-ink-soft">{pack.detail}</p>
          )}
        </div>
      </div>
    </div>
  );
}
