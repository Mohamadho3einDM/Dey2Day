import type { Metadata, Viewport } from "next";
import { Playfair_Display, Vazirmatn } from "next/font/google";
import { headers } from "next/headers";
import { getLocale } from "@/lib/locale";
import { LOCALE_META, type Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

/** Applies the saved (or system) theme before first paint to avoid a flash. */
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("dey-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d){document.documentElement.classList.add("dark");}}catch(e){}})();`;

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  variable: "--font-sans",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const META: Record<Locale, { title: string; description: string; keywords: string[] }> = {
  fa: {
    title: "Dey2day | دِی‌تودی — آرشیو قنادی دی",
    description:
      "Dey2day آرشیو زندهٔ قنادی دی است؛ کیک، نان و شیرینی‌های دست‌ساز با تاریخ پخت، مواد اولیه و داستان هر دستور.",
    keywords: ["قنادی دی", "Dey2day", "کیک دست‌ساز", "نان", "شیرینی", "آرشیو قنادی"],
  },
  en: {
    title: "Dey2day | Dey Bakery — an archive of taste",
    description:
      "Dey2day is the living archive of Dey Bakery: handmade cakes, breads and pastries with the baking date, ingredients and story of every recipe.",
    keywords: ["Dey Bakery", "Dey2day", "handmade cake", "bread", "pastry", "bakery archive"],
  },
  ar: {
    title: "Dey2day | حلويات دي — أرشيف المذاق",
    description:
      "Dey2day هو الأرشيف الحيّ لحلويات دي: كيكات وخبز وحلويات مصنوعة يدويًّا مع تاريخ الخبز والمكوّنات وقصة كل وصفة.",
    keywords: ["حلويات دي", "Dey2day", "كيك مصنوع يدويًّا", "خبز", "حلويات", "أرشيف الحلويات"],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const meta = META[locale];

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: meta.title, template: "%s | Dey2day" },
    description: meta.description,
    applicationName: "Dey2day",
    keywords: meta.keywords,
    verification: {
      google: "6qO6Pgu7u_SPiitw3uSY5YgxyYrVZ0oo6SMKXOO2CDs",
    },
    icons: {
      icon: "/favicon.svg",
      apple: "/brand/dey-logo-256.webp",
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      type: "website",
      siteName: "Dey2day",
      locale: locale === "fa" ? "fa_IR" : locale === "ar" ? "ar_EG" : "en_US",
      images: [{ url: "/brand/dey-logo.webp", width: 1254, height: 1254, alt: "Dey2day" }],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: ["/brand/dey-logo.webp"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#800080",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const meta = LOCALE_META[locale];
  // Minted per request by proxy.ts; without it the browser blocks the
  // theme script under the strict CSP (no 'unsafe-inline').
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang={meta.htmlLang} dir={meta.dir} className={`${vazirmatn.variable} ${playfair.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="alternate" type="application/rss+xml" title="ژورنال دی تو دی" href={`${SITE_URL}/feed.xml`} />
      </head>
      <body>{children}</body>
    </html>
  );
}
