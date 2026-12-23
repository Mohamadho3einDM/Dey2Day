import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Reveal } from "@/components/reveal";
import { type Locale } from "@/lib/i18n";
import { t, localePath } from "@/lib/i18n";
import type { Product } from "@/lib/types";

interface BestSellersProps {
  locale: Locale;
  products: Product[];
}

export function BestSellers({ locale, products }: BestSellersProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-14 md:py-20">
      <div className="wrap">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow">{t(locale, "home.bestSellersEyebrow")}</p>
              <h2 className="mt-4 text-[1.85rem] leading-tight text-plum-deep md:text-[2.4rem]">
                {t(locale, "home.bestSellersTitle")}
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-8 text-ink-soft">
                {t(locale, "home.bestSellersDesc")}
              </p>
            </div>
            <Link
              href={localePath(locale, "/catalog")}
              className="group inline-flex items-center gap-2 text-sm font-medium text-plum"
            >
              {t(locale, "home.allProducts")}
              <span className="grid h-8 w-8 place-items-center rounded-full border border-plum/20 transition group-hover:bg-plum group-hover:text-white">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5" />
                  <path d="m11 6-6 6 6 6" />
                </svg>
              </span>
            </Link>
          </div>
        </Reveal>
      </div>

      <div className="wrap">
        <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-6 [scrollbar-width:none] md:-mx-8 md:px-8 [&::-webkit-scrollbar]:hidden">
        {products.map((product, index) => (
          <Reveal
            key={product.id}
            delay={index * 80}
            className="w-[68vw] max-w-[260px] shrink-0 snap-start sm:w-[260px]"
          >
            <div className="relative">
              <span className="absolute -start-2 -top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-plum-night font-display text-sm text-cream shadow-[0_10px_20px_-12px_rgba(44,10,42,0.8)]">
                {new Intl.NumberFormat(locale === "ar" ? "ar-EG" : locale === "en" ? "en-US" : "fa-IR").format(index + 1)}
              </span>
              <ProductCard product={product} locale={locale} />
            </div>
          </Reveal>
        ))}
        </div>
      </div>
    </section>
  );
}
