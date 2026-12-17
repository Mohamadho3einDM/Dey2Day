import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { JsonLd, breadcrumbJsonLd, breadcrumbLabels, journalItemListJsonLd } from "@/components/structured-data";
import { localePath, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { listJournalPosts } from "@/lib/journal";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const path = "/journal";
  const title = t(locale, "journal.metaTitle");
  const description = t(locale, "journal.metaDesc");
  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      title,
      description,
      url: absoluteUrl(localePath(locale, path)),
      type: "website",
      siteName: "Dey2day",
      locale: locale === "fa" ? "fa_IR" : locale === "ar" ? "ar_EG" : "en_US",
      images: [{ url: "/brand/dey-logo.webp", width: 1254, height: 1254, alt: "Dey2day" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/brand/dey-logo.webp"],
    },
  };
}

export default async function JournalPage() {
  const locale = await getLocale();
  const crumbs = breadcrumbLabels(locale);
  const posts = await listJournalPosts();

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: crumbs.home, path: localePath(locale, "/") },
          { name: t(locale, "journal.title"), path: localePath(locale, "/journal") },
        ])}
      />
      {posts.length > 0 ? (
        <JsonLd data={journalItemListJsonLd(posts, locale, "/journal")} />
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <div className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{t(locale, "journal.title")}</span>
        </nav>

        <div className="mt-8">
          <p className="eyebrow">{t(locale, "journal.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {t(locale, "journal.title")}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-8 text-ink-soft">
            {t(locale, "journal.intro")}
          </p>
        </div>

        <div className="mt-10 grid gap-8 pb-10 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={localePath(locale, `/journal/${post.slug}`)}
              className="group overflow-hidden rounded-[26px] border border-plum/10 bg-white/70 shadow-[0_20px_45px_-38px_rgba(74,18,70,0.5)] transition hover:-translate-y-1"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-lilac-soft">
                <Image
                  src={post.cover}
                  alt={post.title[locale]}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-ink-soft/70">{formatDate(post.publishedAt, locale)}</p>
                <h2 className="mt-2 text-lg font-semibold text-plum-deep group-hover:text-plum">
                  {post.title[locale]}
                </h2>
                <p className="mt-2 line-clamp-3 text-sm leading-7 text-ink-soft">
                  {post.excerpt[locale]}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
