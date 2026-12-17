import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { JsonLd, breadcrumbJsonLd, breadcrumbLabels, articleJsonLd } from "@/components/structured-data";
import { localePath, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { getJournalPost } from "@/lib/journal";
import { absoluteUrl, pageAlternates } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) notFound();
  const locale = await getLocale();
  const path = `/journal/${slug}`;
  const title = post.title[locale];
  const description = post.excerpt[locale];
  const cover = post.cover.startsWith("http") ? post.cover : absoluteUrl(post.cover);

  return {
    title,
    description,
    alternates: pageAlternates(locale, path),
    openGraph: {
      title,
      description,
      url: absoluteUrl(localePath(locale, path)),
      type: "article",
      siteName: "Dey2day",
      locale: locale === "fa" ? "fa_IR" : locale === "ar" ? "ar_EG" : "en_US",
      images: [{ url: cover, width: 1200, height: 630, alt: post.title[locale] }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [cover],
    },
  };
}

interface JournalPostPageProps {
  params: Promise<{ slug: string }>;
}

export default async function JournalPostPage({ params }: JournalPostPageProps) {
  const { slug } = await params;
  const post = await getJournalPost(slug);
  if (!post) notFound();
  const locale = await getLocale();
  const crumbs = breadcrumbLabels(locale);

  return (
    <div className="relative">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: crumbs.home, path: localePath(locale, "/") },
          { name: t(locale, "journal.title"), path: localePath(locale, "/journal") },
          { name: post.title[locale], path: localePath(locale, `/journal/${slug}`) },
        ])}
      />
      <JsonLd data={articleJsonLd(post, locale, `/journal/${slug}`)} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-lilac-soft/70 via-cream to-transparent" />

      <article className="wrap relative pt-10 md:pt-14">
        <nav aria-label={t(locale, "breadcrumb.aria")} className="flex items-center gap-2 text-xs text-ink-soft">
          <Link href={localePath(locale, "/")} className="transition hover:text-plum">
            {t(locale, "breadcrumb.home")}
          </Link>
          <span className="text-plum/30">/</span>
          <Link href={localePath(locale, "/journal")} className="transition hover:text-plum">
            {t(locale, "journal.title")}
          </Link>
          <span className="text-plum/30">/</span>
          <span className="text-plum-deep">{post.title[locale]}</span>
        </nav>

        <header className="mt-8 max-w-3xl">
          <p className="eyebrow">{t(locale, "journal.eyebrow")}</p>
          <h1 className="mt-4 text-[2.1rem] leading-tight text-plum-deep md:text-[3rem]">
            {post.title[locale]}
          </h1>
          <p className="mt-4 text-sm text-ink-soft/70">{formatDate(post.publishedAt, locale)}</p>
        </header>

        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-[32px] border border-plum/10 bg-lilac-soft">
          <Image
            src={post.cover}
            alt={post.title[locale]}
            fill
            sizes="(max-width: 768px) 100vw, 900px"
            className="object-cover"
            priority
          />
        </div>

        <div className="prose-dey mt-8 max-w-3xl">
          {post.body[locale].map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-10">
          <Link href={localePath(locale, "/journal")} className="btn btn-ghost btn-sm">
            {t(locale, "journal.back")}
          </Link>
        </div>
      </article>
    </div>
  );
}
