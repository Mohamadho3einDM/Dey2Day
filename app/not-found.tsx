import type { Metadata } from "next";
import Link from "next/link";
import { BrandWordmark } from "@/components/brand-wordmark";
import { t } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: { absolute: "404 | Dey2day" },
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const locale = await getLocale();

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-6 py-20">
      <div className="hero-glow pointer-events-none absolute inset-0" />
      <div className="relative text-center">
        <Link href="/" className="font-display text-2xl tracking-tight text-plum-deep">
          <BrandWordmark />
        </Link>
        <p className="mt-12 font-display text-[7rem] leading-none text-plum/15">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-plum-deep">
          {t(locale, "notfound.title")}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-ink-soft">
          {t(locale, "notfound.desc")}
        </p>
        <Link href="/catalog" className="btn btn-primary mt-8">
          {t(locale, "notfound.cta")}
        </Link>
      </div>
    </main>
  );
}
