import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { JsonLd, breadcrumbJsonLd, breadcrumbLabels, articleJsonLd } from "@/components/structured-data";
import { localePath, t } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { getLocale } from "@/lib/locale";
import { getJournalPost, listJournalPosts } from "@/lib/journal";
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
  const relatedPosts = (await listJournalPosts())
    .filter((item) => item.slug !== post.slug)
    .slice(0, 3);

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
            fetchPriority="high"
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

      {relatedPosts.length > 0 && (
        <section className="wrap mt-12 md:mt-16 pb-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">{t(locale, "journal.title")}</p>
              <h2 className="mt-4 text-[1.7rem] leading-tight text-plum-deep md:text-[2.2rem]">
                {t(locale, "journal.title")}
              </h2>
            </div>
            <Link href={localePath(locale, "/journal")} className="text-sm text-plum transition hover:text-plum-deep">
              {t(locale, "journal.back")}
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((item) => (
              <Link
                key={item.slug}
                href={localePath(locale, `/journal/${item.slug}`)}
                className="group overflow-hidden rounded-[26px] border border-plum/10 bg-white/70 shadow-[0_20px_40px_-38px_rgba(74,18,70,0.5)] transition hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-lilac-soft">
                  <Image
                    src={item.cover}
                    alt={item.title[locale]}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-5">
                  <p className="text-xs text-ink-soft/70">{formatDate(item.publishedAt, locale)}</p>
                  <h3 className="mt-2 text-lg font-semibold text-plum-deep group-hover:text-plum">
                    {item.title[locale]}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-7 text-ink-soft">
                    {item.excerpt[locale]}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
