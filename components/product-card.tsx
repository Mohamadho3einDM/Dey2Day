import Image from "next/image";
import Link from "next/link";
import { Tilt } from "@/components/tilt";
import { formatDate } from "@/lib/format";
import { localePath, t, type Locale } from "@/lib/i18n";
import { categoryLabel } from "@/lib/i18n/category-label";
import { localizedProductText } from "@/lib/i18n/catalog-data";
import { SEED_PRODUCTS } from "@/lib/seed-data";
import type { Product } from "@/lib/types";

interface ProductCardProps {
  product: Product;
  eager?: boolean;
  locale?: Locale;
}

export function ProductCard({ product, eager = false, locale = "fa" }: ProductCardProps) {
  const cover = product.media.find((item) => item.type === "image");
  const videoCount = product.media.filter((item) => item.type === "video").length;
  const seed = SEED_PRODUCTS.find((item) => item.slug === product.slug);
  const text = localizedProductText(product, seed, locale);

  return (
    <Link href={localePath(locale, `/products/${product.slug}`)} className="group block">
      <Tilt className="rounded-[26px]" max={9}>
        <div className="relative aspect-4/5 overflow-hidden rounded-[26px] border border-plum/8 bg-lilac-soft shadow-[0_20px_45px_-38px_rgba(74,18,70,0.5)]">
        {cover ? (
          <Image
            src={cover.url}
            alt={text.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            priority={eager}
            fetchPriority={eager ? "high" : undefined}
            className="object-cover transition duration-[900ms] ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-lilac-soft via-blush/60 to-mint/50">
            <span className="font-display text-5xl text-plum/30">Dey</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-plum-night/45 via-transparent to-transparent opacity-70 transition group-hover:opacity-90" />

        <span className="absolute start-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[0.68rem] font-semibold text-plum-deep backdrop-blur">
          {categoryLabel(product.category, locale)}
        </span>

        {product.isArchived && (
          <span className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-plum-night/85 px-3 py-1 text-[0.66rem] font-medium text-blush backdrop-blur">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="5" width="18" height="4" rx="1" />
              <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
              <path d="M10 14h4" />
            </svg>
            {t(locale, "card.archived")}
          </span>
        )}

        {videoCount > 0 && !product.isArchived && (
          <span className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[0.66rem] font-medium text-plum-deep backdrop-blur">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            {t(locale, "card.video")}
          </span>
        )}

        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[0.7rem] text-cream/70">{t(locale, "card.bakingDate")}</p>
            <p className="mt-0.5 text-[0.82rem] font-medium text-cream">
              {formatDate(product.bakingDate, locale)}
            </p>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-white/40 text-cream transition duration-500 group-hover:bg-cream group-hover:text-plum-deep">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </span>
        </div>
        </div>
      </Tilt>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[1.02rem] font-semibold text-ink transition-colors group-hover:text-plum">
            {text.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-xs text-ink-soft/80">
            {product.isArchived
              ? t(locale, "card.archivedCaption")
              : t(locale, "card.activeCaption")}
          </p>
        </div>
        {product.isFeatured && (
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[0.66rem] font-medium text-plum">
            <span className="h-1.5 w-1.5 rounded-full bg-goose" />
            {t(locale, "card.featured")}
          </span>
        )}
      </div>
    </Link>
  );
}
